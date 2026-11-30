"""How many runs carry each flag shown as a pill on the Run page and described on the About page.

Counted from the database itself, so the About page needs no hand-edited numbers after a release.
"""
from typing import Any, Dict, List

from sqlalchemy import select
from sqlalchemy.sql import func

from . import weebill_only
from .models import NcbiMetadata, ParsedSampleAttribute

# Flag key -> [(label, column of parsed_sample_attributes)], matching constants/runFlags.js on the front end.
FLAG_COLUMNS = {
    'low_complexity': [('Flagged', ParsedSampleAttribute.low_complexity)],
    'non_metagenome_organism': [
        ('Strict', ParsedSampleAttribute.non_metagenome_organism_strict),
        ('Loose', ParsedSampleAttribute.non_metagenome_organism_loose)],
    'synthetic': [('Flagged', ParsedSampleAttribute.synthetic)],
    'rna_or_non_dna': [
        ('Strict', ParsedSampleAttribute.rna_or_non_dna_strict),
        ('Loose', ParsedSampleAttribute.rna_or_non_dna_loose)],
    'domain_only': [
        ('GTDB', ParsedSampleAttribute.domain_only_gtdb),
        ('GlobDB', ParsedSampleAttribute.domain_only_globdb),
        ('Both', ParsedSampleAttribute.domain_only_both)],
}


def query_flag_counts(session) -> Dict[str, Any]:
    """{'total_runs': n, 'flags': {key: [{'label': ..., 'runs': n}, ...]}}.

    A flag the database cannot count (Weebill only, when its table was never loaded) is left out,
    so the page keeps whatever it had for it.
    """
    total_runs = session.execute(select(func.count()).select_from(NcbiMetadata)).scalar()
    entries = [(key, label, column) for key, columns in FLAG_COLUMNS.items() for label, column in columns]
    # Every count in one pass over the runs.
    counts = session.execute(select(*[func.count().filter(column.is_(True)) for _, _, column in entries])).one()
    flags: Dict[str, List[Dict[str, Any]]] = {}
    for (key, label, _), runs in zip(entries, counts):
        flags.setdefault(key, []).append({'label': label, 'runs': runs})
    if weebill_only.is_available(session.connection()):
        flags['weebill_only'] = [{'label': 'Flagged', 'runs': session.execute(
            select(func.count()).select_from(weebill_only.runs_table())).scalar()}]
    return {'total_runs': total_runs, 'flags': flags}
