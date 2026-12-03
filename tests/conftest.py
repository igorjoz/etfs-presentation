import pytest

from scripts.generate_data import generate


@pytest.fixture(scope="session")
def data():
    return generate()
