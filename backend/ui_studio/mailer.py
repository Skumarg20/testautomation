"""Sends the Studio's e-mails ("Forgot password?" links) through the mail server set on Team > Users > Mail."""
from __future__ import annotations

import smtplib
import ssl
from email.message import EmailMessage

from ui_studio import accounts

TIMEOUT = 20


class MailError(RuntimeError):
    pass


def send(to: str, subject: str, text: str, cc: list[str] | None = None) -> None:
    m = accounts.mail_settings(with_password=True)
    if not (m["host"] and m["sender"]):
        raise MailError("No mail server is set (Team > Users > Mail).")
    msg = EmailMessage()
    msg["From"], msg["To"], msg["Subject"] = f"MargBooks Test Studio <{m['sender']}>", to, subject
    if cc:
        msg["Cc"] = ", ".join(cc)
    msg.set_content(text)
    ctx = ssl.create_default_context()
    try:
        if m["security"] == "ssl":
            srv = smtplib.SMTP_SSL(m["host"], m["port"], timeout=TIMEOUT, context=ctx)
        else:
            srv = smtplib.SMTP(m["host"], m["port"], timeout=TIMEOUT)
        with srv:
            if m["security"] == "starttls":
                srv.starttls(context=ctx)
            if m["user"]:
                srv.login(m["user"], m["password"])
            srv.send_message(msg)
    except (OSError, smtplib.SMTPException) as e:
        raise MailError(f"The mail server did not take the mail: {e}") from e


def reset_mail(to: str, link: str, hours: float) -> None:
    send(to, "Set a new password for MargBooks Test Studio",
         "Someone (we hope you) asked for a new password for MargBooks Test Studio.\n\n"
         f"Open this link to set it. It works once and for {hours:g} hours:\n{link}\n\n"
         "If you did not ask for it, ignore this mail: your password stays as it is.\n")
