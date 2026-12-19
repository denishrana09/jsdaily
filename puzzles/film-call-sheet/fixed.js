export function callSheet(shots, cast) {
  const plan = shots
    .filter((shot) => shot.status !== 'cut')
    .sort((a, b) => a.startsAt - b.startsAt);
  const byScene = Map.groupBy(plan, (shot) => shot.scene);

  return [...byScene].map(([scene, sceneShots]) => {
    const actorIds = new Set(sceneShots.flatMap((shot) => shot.actorIds));

    return {
      title: `Scene ${scene}`,
      startsAt: sceneShots[0].startsAt,
      shotCount: sceneShots.length,
      actors: [...actorIds].map((id) => cast.get(id)),
    };
  });
}
