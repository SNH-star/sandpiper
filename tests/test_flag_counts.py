"""api.flag_counts: runs per flag, counted from the database for the About page."""
import os
import sys

import duckdb
import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import Session

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'backend'))

from api.flag_counts import query_flag_counts  # noqa: E402

FLAG_COLUMNS = (
    'low_complexity', 'non_metagenome_organism_strict', 'non_metagenome_organism_loose', 'synthetic',
    'rna_or_non_dna_strict', 'rna_or_non_dna_loose', 'domain_only_gtdb', 'domain_only_globdb', 'domain_only_both')


def _database(tmp_path, with_weebill_table):
    path = str(tmp_path / 'flags.duckdb')
    connection = duckdb.connect(path)
    connection.execute('CREATE TABLE ncbi_metadata (id INTEGER PRIMARY KEY, acc VARCHAR)')
    connection.execute("INSERT INTO ncbi_metadata VALUES (1,'SRR1'),(2,'SRR2'),(3,'SRR3'),(4,'SRR4')")
    columns = ', '.join(f'{name} BOOLEAN' for name in FLAG_COLUMNS)
    connection.execute(f'CREATE TABLE parsed_sample_attributes (run_id INTEGER, {columns})')
    # Run 1: low complexity, strict and loose non-metagenome, domain-only in both. Run 2: loose non-metagenome
    # and GTDB-only domain-only. Run 3: synthetic, with an unknown (NULL) domain-only. Run 4: nothing.
    rows = {
        1: dict(low_complexity=True, non_metagenome_organism_strict=True, non_metagenome_organism_loose=True,
                domain_only_gtdb=True, domain_only_globdb=True, domain_only_both=True),
        2: dict(non_metagenome_organism_loose=True, domain_only_gtdb=True, domain_only_globdb=False,
                domain_only_both=False),
        3: dict(synthetic=True),
        4: dict(),
    }
    for run_id, flags in rows.items():
        values = ', '.join('NULL' if flags.get(name) is None else str(flags[name]).upper() for name in FLAG_COLUMNS)
        connection.execute(f'INSERT INTO parsed_sample_attributes VALUES ({run_id}, {values})')
    if with_weebill_table:
        connection.execute('CREATE TABLE weebill_only_runs (run_id INTEGER PRIMARY KEY)')
        connection.execute('INSERT INTO weebill_only_runs VALUES (3), (4)')
    connection.close()
    return create_engine('duckdb:///' + path)


def _counts(tmp_path, with_weebill_table=True):
    engine = _database(tmp_path, with_weebill_table)
    try:
        with Session(engine) as session:
            return query_flag_counts(session)
    finally:
        engine.dispose()


def _runs(result, key):
    return {row['label']: row['runs'] for row in result['flags'][key]}


def test_the_total_is_every_run_not_only_the_flagged_ones(tmp_path):
    assert _counts(tmp_path)['total_runs'] == 4


def test_a_flag_with_one_version_counts_the_runs_that_carry_it(tmp_path):
    result = _counts(tmp_path)
    assert _runs(result, 'low_complexity') == {'Flagged': 1}
    assert _runs(result, 'synthetic') == {'Flagged': 1}


def test_strict_and_loose_versions_are_counted_separately(tmp_path):
    assert _runs(_counts(tmp_path), 'non_metagenome_organism') == {'Strict': 1, 'Loose': 2}


def test_domain_only_counts_each_database_and_both_and_ignores_unknown_and_false(tmp_path):
    assert _runs(_counts(tmp_path), 'domain_only') == {'GTDB': 2, 'GlobDB': 1, 'Both': 1}


def test_a_flag_nobody_carries_is_zero_not_missing(tmp_path):
    assert _runs(_counts(tmp_path), 'rna_or_non_dna') == {'Strict': 0, 'Loose': 0}


def test_weebill_only_is_counted_from_its_own_table(tmp_path):
    assert _runs(_counts(tmp_path), 'weebill_only') == {'Flagged': 2}


def test_a_database_without_the_weebill_table_leaves_that_flag_out_instead_of_failing(tmp_path):
    result = _counts(tmp_path, with_weebill_table=False)
    assert 'weebill_only' not in result['flags']
    assert _runs(result, 'synthetic') == {'Flagged': 1}
