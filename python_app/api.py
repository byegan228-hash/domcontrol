"""HTTP-клиент DomControl API для Python/PySide6 приложения."""
from __future__ import annotations

import json
import os
import urllib.error
import urllib.parse
import urllib.request
from typing import Any

DEFAULT_API_URL = (
    "https://br-plain-wildflower-bg4wvdcz-api.compute.c-9.eu-central-1.aws.neon.tech"
)


class ApiError(Exception):
    """Ошибка запроса к API DomControl."""


class ApiClient:
    def __init__(self, base_url: str | None = None, token: str | None = None) -> None:
        self.base_url = (base_url or os.getenv("DOMCONTROL_API_URL") or DEFAULT_API_URL).rstrip("/")
        self.token = token or ""

    # ── низкий уровень ────────────────────────────────────────────────
    def _request(self, method: str, path: str, body: dict[str, Any] | None = None, timeout: int = 35) -> Any:
        url = f"{self.base_url}{path}"
        data = None
        headers = {"Accept": "application/json"}
        if body is not None:
            data = json.dumps(body).encode("utf-8")
            headers["Content-Type"] = "application/json"
        if self.token:
            headers["Authorization"] = f"Bearer {self.token}"
        request = urllib.request.Request(url, data=data, headers=headers, method=method)
        try:
            with urllib.request.urlopen(request, timeout=timeout) as response:
                raw = response.read().decode("utf-8")
                return json.loads(raw) if raw else {}
        except urllib.error.HTTPError as error:
            raw = error.read().decode("utf-8", errors="replace")
            message = raw
            try:
                parsed = json.loads(raw)
                if isinstance(parsed, dict) and parsed.get("error"):
                    message = str(parsed["error"])
            except Exception:
                pass
            raise ApiError(message or f"Ошибка сервера ({error.code})") from error
        except urllib.error.URLError as error:
            raise ApiError(f"Нет связи с сервером: {error.reason}") from error
        except TimeoutError as error:
            raise ApiError("Сервер не ответил вовремя. Попробуйте ещё раз.") from error

    # ── авторизация ───────────────────────────────────────────────────
    def login(self, email: str, password: str) -> dict[str, Any]:
        result = self._request(
            "POST",
            "/api/auth/login",
            {"email": email.strip().lower(), "password": password},
        )
        self.token = str(result.get("token", ""))
        return result

    def register(self, payload: dict[str, Any]) -> dict[str, Any]:
        result = self._request("POST", "/api/auth/register", payload)
        self.token = str(result.get("token", ""))
        return result

    def add_resident(self, payload: dict[str, Any]) -> dict[str, Any]:
        """Создать учётную запись жителя (доступно сотрудникам УК)."""
        return self._request("POST", "/api/residents", payload)

    def me(self) -> dict[str, Any]:
        return self._request("GET", "/api/me")

    def bootstrap(self) -> dict[str, Any]:
        return self._request("GET", "/api/bootstrap")

    def demo_accounts(self) -> list[dict[str, Any]]:
        try:
            return list(self._request("GET", "/api/demo-accounts").get("accounts", []))
        except ApiError:
            return []

    # ── заявки ────────────────────────────────────────────────────────
    def create_request(self, payload: dict[str, Any]) -> dict[str, Any]:
        return self._request("POST", "/api/requests", payload)

    def update_request(self, request_id: str, patch: dict[str, Any]) -> dict[str, Any]:
        return self._request("PATCH", f"/api/requests/{urllib.parse.quote(request_id)}", patch)

    # ── сообщения ─────────────────────────────────────────────────────
    def send_message(self, conversation_id: str | None, text: str, recipient: str | None = None) -> dict[str, Any]:
        payload: dict[str, Any] = {"text": text}
        if conversation_id:
            payload["conversationId"] = conversation_id
        if recipient:
            payload["recipient"] = recipient
        return self._request("POST", "/api/messages", payload)

    # ── парковка / уборка / объявления ────────────────────────────────
    def add_parking(self, payload: dict[str, Any]) -> dict[str, Any]:
        return self._request("POST", "/api/parking", payload)

    def update_parking(self, space_id: str, patch: dict[str, Any]) -> dict[str, Any]:
        return self._request("PATCH", f"/api/parking/{urllib.parse.quote(space_id)}", patch)

    def add_cleaning(self, payload: dict[str, Any]) -> dict[str, Any]:
        return self._request("POST", "/api/cleaning", payload)

    def update_cleaning(self, task_id: str, patch: dict[str, Any]) -> dict[str, Any]:
        return self._request("PATCH", f"/api/cleaning/{urllib.parse.quote(task_id)}", patch)

    def add_announcement(self, payload: dict[str, Any]) -> dict[str, Any]:
        return self._request("POST", "/api/announcements", payload)

    def update_announcement(self, announcement_id: str, patch: dict[str, Any]) -> dict[str, Any]:
        return self._request(
            "PATCH", f"/api/announcements/{urllib.parse.quote(announcement_id)}", patch
        )

    # ── финансы / показания / профиль ─────────────────────────────────
    def pay_bill(self, bill_id: str, method: str = "Kaspi Gold") -> dict[str, Any]:
        return self._request("POST", f"/api/bills/{urllib.parse.quote(bill_id)}/pay", {"method": method})

    def add_bill(self, payload: dict[str, Any]) -> dict[str, Any]:
        return self._request("POST", "/api/bills", payload)

    def save_meters(self, payload: dict[str, Any]) -> dict[str, Any]:
        return self._request("POST", "/api/meters", payload)

    def mark_notification(self, notification_id: str | None = None) -> dict[str, Any]:
        return self._request("PATCH", f"/api/notifications/{notification_id or 'all'}/read")

    def update_profile(self, payload: dict[str, Any]) -> dict[str, Any]:
        return self._request("PATCH", "/api/me", payload)

    def change_password(self, current: str, new: str) -> dict[str, Any]:
        return self._request("PATCH", "/api/me/password", {"current": current, "next": new})

    # ── роли и права ──────────────────────────────────────────────────
    def update_permission(self, role: str, permission: str, allowed: bool) -> dict[str, Any]:
        return self._request(
            "PATCH", "/api/permissions", {"role": role, "permission": permission, "allowed": allowed}
        )

    def update_user_role(self, user_id: str, role: str) -> dict[str, Any]:
        return self._request("PATCH", f"/api/users/{urllib.parse.quote(user_id)}/role", {"role": role})

    # ── ИИ ────────────────────────────────────────────────────────────
    def ask_ai(self, message: str, history: list[dict[str, str]] | None = None, language: str = "RU") -> dict[str, Any]:
        return self._request(
            "POST",
            "/api/ai/chat",
            {"message": message, "history": history or [], "language": language},
            timeout=45,
        )
