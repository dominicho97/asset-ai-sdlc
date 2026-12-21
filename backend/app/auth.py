from dataclasses import dataclass
from json import load
from urllib.error import HTTPError, URLError
from urllib.request import Request as RemoteRequest
from urllib.request import urlopen

from fastapi import Request

from backend.app.errors import Problem


@dataclass(frozen=True)
class Actor:
    id: str
    label: str

    def attribution(self, *, new=False):
        changes = {"updated_by": self.id}
        if new:
            changes.update(created_by=self.id, creator_label=self.label)
        return changes


SAMPLE_ACTOR = Actor("sample-data", "Sample data")


def verify_supabase(url: str, key: str, token: str) -> Actor | None:
    request = RemoteRequest(
        f"{url}/auth/v1/user",
        headers={"apikey": key, "Authorization": f"Bearer {token}"},
    )
    try:
        with urlopen(request, timeout=5) as response:
            user = load(response)
    except HTTPError as exc:
        if exc.code in (400, 401, 403):
            return None
        raise Problem(
            503, "auth_unavailable", "Sign-in service is unavailable"
        ) from exc
    except (URLError, TimeoutError, ValueError) as exc:
        raise Problem(
            503, "auth_unavailable", "Sign-in service is unavailable"
        ) from exc
    if (
        not isinstance(user, dict)
        or not isinstance(user.get("id"), str)
        or not user["id"]
    ):
        return None
    metadata = user.get("user_metadata")
    metadata = metadata if isinstance(metadata, dict) else {}
    names = (metadata.get("display_name"), metadata.get("full_name"), user.get("email"))
    label = next(
        (name.strip() for name in names if isinstance(name, str) and name.strip()),
        "Team member",
    )
    return Actor(user["id"], label)


def authenticate(request: Request):
    scheme, _, token = request.headers.get("authorization", "").partition(" ")
    if scheme.lower() == "bearer" and token:
        actor = request.app.state.verify_token(token)
        if actor is not None:
            request.state.actor = actor
            return
    raise Problem(401, "unauthorized", "Sign in to continue")
