"""Small API answers the search boxes and the Run page rely on: taxon suggestions (/taxonomy_search_hints)
and the answer for a run Sandpiper does not have (/metadata)."""
import os
import sys

os.environ['SANDPIPER_TESTING'] = '1'  # must be set before api.config is imported

import duckdb  # noqa: E402
import pytest  # noqa: E402

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'backend'))

from api.api import TAXON_HINTS_ANY_DATABASE_SQL, TAXON_HINTS_ONE_DATABASE_SQL  # noqa: E402


@pytest.fixture()
def con():
    con = duckdb.connect(':memory:')
    con.execute('CREATE TABLE taxonomies (name VARCHAR, taxonomy_type VARCHAR)')
    con.execute(
        "INSERT INTO taxonomies VALUES "
        "('c__Bog-38', 'gtdb'), ('c__Bog-38', 'globdb'), "
        "('c__Bog-30', 'globdb'), ('c__Bog-31', 'gtdb'), ('p__Other', 'gtdb')"
    )
    yield con
    con.close()


def _names(con, sql, **params):
    # The endpoint binds :name parameters through SQLAlchemy; duckdb takes $name.
    return [row[0] for row in con.execute(sql.replace(':', '$'), params).fetchall()]


def test_a_name_in_both_databases_is_suggested_once(con):
    names = _names(con, TAXON_HINTS_ANY_DATABASE_SQL, taxon='%c\\_\\_bog-3%')
    assert names.count('c__Bog-38') == 1
    assert sorted(names) == ['c__Bog-30', 'c__Bog-31', 'c__Bog-38']


def test_names_keep_the_old_order_database_then_name(con):
    names = _names(con, TAXON_HINTS_ANY_DATABASE_SQL, taxon='%c\\_\\_bog-3%')
    # As before: by database ('globdb' sorts before 'gtdb'), then by name. A name in both counts as its first.
    assert names == ['c__Bog-30', 'c__Bog-38', 'c__Bog-31']


def test_one_database_lists_only_its_names(con):
    names = _names(con, TAXON_HINTS_ONE_DATABASE_SQL, taxon='%c\\_\\_bog-3%', taxonomy_type='gtdb')
    assert names == ['c__Bog-31', 'c__Bog-38']


# The endpoint itself, against the test database: every answer has the same shape, so the search
# boxes never receive a bare list holding a message instead of names.
@pytest.fixture(scope='module')
def client():
    from api.application import create_app
    return create_app().test_client()


def _hints(client, taxon):
    response = client.get(f'/api/taxonomy_search_hints/{taxon}')
    assert response.status_code == 200, response.get_data(as_text=True)
    return response.get_json()


def test_a_search_shorter_than_three_characters_gives_no_names(client):
    assert _hints(client, 'ab') == {'taxonomies': []}


def test_a_search_matching_nothing_gives_no_names(client):
    assert _hints(client, 'zzqqxxnotataxon') == {'taxonomies': []}


# A run that is not in the database: the Run page shows it as "not found", not as a failure.
def test_a_run_not_in_the_database_is_reported_as_not_found(client):
    response = client.get('/api/metadata/SRR0000000000')
    assert response.status_code == 200
    body = response.get_json()
    assert body['not_found'] is True
    assert body['error'] == 'No metadata found for SRR0000000000. If you believe this is a real run, let us know.'
