from typing import Annotated
from pydantic import BaseModel, ConfigDict, StringConstraints, field_validator
from email_validator import validate_email, EmailNotValidError
from urllib.parse import urlparse
from typing import Literal

Name = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1)]


class Organization(BaseModel):
    model_config = ConfigDict(extra="forbid")
    name: Name
    website: str | None = None
    industry: str | None = None
    notes: str | None = None

    @field_validator("website", "industry", "notes", mode="before")
    @classmethod
    def optional_text(cls, value):
        return value.strip() or None if isinstance(value, str) else value

    @field_validator("website")
    @classmethod
    def website_url(cls, value):
        if value and (urlparse(value).scheme not in ("http", "https") or not urlparse(value).hostname):
            raise ValueError("Enter an HTTP or HTTPS website")
        return value


class OrganizationPatch(Organization):
    name: Name = None  # Omitted fields differ from explicit null, which fails validation.


class Contact(BaseModel):
    model_config = ConfigDict(extra="forbid")
    name: Name
    status: Literal["lead", "qualified", "customer"] = "lead"
    email: str | None = None
    phone: str | None = None
    job_title: str | None = None
    organization_id: str | None = None

    @field_validator("email", "phone", "job_title", "organization_id", mode="before")
    @classmethod
    def optional_text(cls, value):
        return value.strip() or None if isinstance(value, str) else value

    @field_validator("email")
    @classmethod
    def email_format(cls, value):
        if value:
            try:
                validate_email(value, check_deliverability=False, test_environment=True)
            except EmailNotValidError as exc:
                raise ValueError("Enter a valid email address") from exc
        return value


class ContactPatch(Contact):
    name: Name = None
