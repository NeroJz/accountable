import pytest

from backend import main


@pytest.fixture(autouse=True)
def dist(tmp_path, monkeypatch):
    """A small built frontend in place of frontend/dist."""
    (tmp_path / "assets").mkdir()
    (tmp_path / "index.html").write_text("<html>the app</html>")
    (tmp_path / "assets" / "app.js").write_text("console.log(1)")
    (tmp_path / "secret.txt").write_text("outside")
    built = tmp_path / "dist"
    built.mkdir()
    for name in ("index.html", "assets"):
        (tmp_path / name).rename(built / name)
    monkeypatch.setattr(main, "DIST", built)
    return built


def test_the_built_app_is_served_at_the_root(client):
    response = client.get("/")
    assert (response.status_code, response.text) == (200, "<html>the app</html>")


def test_a_record_address_gets_the_app(client):
    assert client.get("/deals/3").text == "<html>the app</html>"


def test_the_app_is_served_without_a_token(sign_in):
    anonymous = sign_in()
    anonymous.headers.pop("Authorization")
    assert anonymous.get("/deals/3").status_code == 200


def test_a_file_in_dist_is_served_as_itself(client):
    assert client.get("/assets/app.js").text == "console.log(1)"


def test_an_unknown_api_address_is_a_json_404_not_the_app(client):
    response = client.get("/api/nothing-here")
    assert response.status_code == 404
    assert response.json() == {"detail": "Not found"}


def test_a_path_out_of_dist_gets_the_app_not_the_file(client):
    assert client.get("/%2e%2e/secret.txt").text == "<html>the app</html>"


def test_a_missing_build_is_a_404(client, monkeypatch, tmp_path):
    monkeypatch.setattr(main, "DIST", tmp_path / "missing")
    assert client.get("/").status_code == 404
