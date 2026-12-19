export class DoorLog {
  constructor(activeBadges) {
    this.activeBadges = new Set(activeBadges);
    this.unknown = [];
  }

  parseLine(line) {
    const [time, badge, door] = line.split('\t');
    return { time, badge, door };
  }

  checkBadge(entry) {
    const active = this.activeBadges.has(entry.badge);
    if (!active) this.unknown.push(entry);
    return active;
  }

  read(lines) {
    const entries = lines.map(this.parseLine);
    return entries.filter((entry) => this.checkBadge(entry));
  }
}
