import json

from element_mcp import server


def test_mcp_tools_registered():
    tools = {t.name for t in server.mcp._tool_manager.list_tools()}
    assert {"find_interactable_elements", "get_model_info", "render_wireframe_svg"} <= tools


def test_get_model_info_handles_uninitialized_cleanly(monkeypatch):
    monkeypatch.setattr(server, "_ENGINE", None)
    monkeypatch.setattr(server, "resolve_model_dir", lambda *_: (_ for _ in ()).throw(FileNotFoundError("no weights")))
    info = json.loads(server.get_model_info())
    assert info["status"] == "uninitialized"
    assert "CPUExecutionProvider" in info["available_providers"]
