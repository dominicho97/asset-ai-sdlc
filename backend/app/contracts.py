import re
from datetime import date
from typing import Annotated, Literal
from urllib.parse import urlparse

from email_validator import EmailNotValidError, validate_email
from pydantic import (
    AwareDatetime,
    BaseModel,
    ConfigDict,
    Field,
    StringConstraints,
    field_validator,
    model_validator,
)
from pydantic_core import PydanticCustomError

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
        if value and (
            urlparse(value).scheme not in ("http", "https")
            or not urlparse(value).hostname
        ):
            raise ValueError("Enter an HTTP or HTTPS website")
        return value


class OrganizationPatch(Organization):
    name: Annotated[Name, Field(default=None)]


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
    name: Annotated[Name, Field(default=None)]


Stage = Literal["new", "qualified", "proposal", "negotiation", "won", "lost"]
MAX_SAFE_JSON_INTEGER = 9_007_199_254_740_991
Cents = Annotated[int, Field(strict=True, ge=0, le=MAX_SAFE_JSON_INTEGER)]
Probability = Annotated[int, Field(strict=True, ge=0, le=100)]


def aggregate_cents(value: int) -> int | str:
    """Keep ordinary JSON amounts numeric and preserve larger amounts exactly."""
    return value if value <= MAX_SAFE_JSON_INTEGER else str(value)


class Deal(BaseModel):
    model_config = ConfigDict(extra="forbid")
    name: Name
    organization_id: Name
    main_contact_id: Name
    value_cents: Cents
    expected_close_date: date
    stage: Stage = "new"
    probability: Annotated[Probability, Field(default=None)]
    actual_close_date: date | None = None

    @field_validator("expected_close_date", "actual_close_date", mode="before")
    @classmethod
    def date_only(cls, value):
        return date_only(value)


class DealPatch(Deal):
    name: Annotated[Name, Field(default=None)]
    organization_id: Annotated[Name, Field(default=None)]
    main_contact_id: Annotated[Name, Field(default=None)]
    value_cents: Annotated[Cents, Field(default=None)]
    expected_close_date: Annotated[date, Field(default=None)]


def date_only(value):
    if value is not None and (
        not isinstance(value, str) or not re.fullmatch(r"\d{4}-\d{2}-\d{2}", value)
    ):
        raise ValueError("Enter a date in YYYY-MM-DD format")
    return value


class ActivityFields(BaseModel):
    model_config = ConfigDict(extra="forbid")
    type: Literal["note", "call", "email"]
    description: Name
    occurred_at: Annotated[AwareDatetime, Field(default=None)]
    follow_up_date: date | None = None

    @field_validator("follow_up_date", mode="before")
    @classmethod
    def validate_date(cls, value):
        return date_only(value)

    @field_validator("occurred_at", mode="before")
    @classmethod
    def validate_time(cls, value):
        if not isinstance(value, str):
            raise PydanticCustomError(
                "timestamp_type", "Enter a timestamp with a time zone"
            )
        return value


class Activity(ActivityFields):
    contact_id: Name | None = None
    deal_id: Name | None = None

    @model_validator(mode="after")
    def one_parent(self):
        if (self.contact_id is None) == (self.deal_id is None):
            raise ValueError("Select exactly one contact or deal")
        return self


class ActivityPatch(ActivityFields):
    type: Annotated[Literal["note", "call", "email"], Field(default=None)]
    description: Annotated[Name, Field(default=None)]
    completed: Annotated[bool, Field(strict=True, default=None)]
