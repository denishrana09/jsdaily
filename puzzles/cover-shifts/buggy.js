// Shift and absence times are Date objects.
export function coverAbsence(roster, absence) {
  const proposal = JSON.parse(JSON.stringify(roster));
  proposal.status = 'proposed';

  for (const shift of proposal.shifts) {
    if (shift.nurse !== absence.nurse) continue;

    if (shift.startsAt < absence.until && shift.endsAt > absence.from) {
      shift.nurse = absence.substitute;
      shift.coveringFor = absence.nurse;
    }
  }

  return proposal;
}
