import { calcRobotStats, getPartById } from './parts.js';

// Simulates a turn-based battle and returns a log + winner
export function simulateBattle(robot1, robot2) {
  const s1 = calcRobotStats(robot1);
  const s2 = calcRobotStats(robot2);

  let hp1 = s1.durability * 5 + 50;
  let hp2 = s2.durability * 5 + 50;
  const maxHp1 = hp1, maxHp2 = hp2;

  // Speed based on inverse weight
  const speed1 = Math.max(1, 50 - s1.weight);
  const speed2 = Math.max(1, 50 - s2.weight);

  const log = [];
  let turn = 0;
  const name1 = robot1.name || 'Robot 1';
  const name2 = robot2.name || 'Robot 2';

  log.push({ text: `⚔️ ${name1} vs ${name2} — FIGHT!`, type: 'system' });

  while (hp1 > 0 && hp2 > 0 && turn < 30) {
    turn++;
    // Determine who attacks first
    const first = speed1 + Math.random() * 10 >= speed2 + Math.random() * 10 ? 1 : 2;

    for (const attacker of (first === 1 ? [1, 2] : [2, 1])) {
      if (hp1 <= 0 || hp2 <= 0) break;
      const atkStats = attacker === 1 ? s1 : s2;
      const defStats = attacker === 1 ? s2 : s1;
      const atkName = attacker === 1 ? name1 : name2;
      const defName = attacker === 1 ? name2 : name1;

      // Hit chance based on speed diff
      const hitChance = 0.7 + (atkStats.power - defStats.weight) * 0.005;
      const hit = Math.random() < Math.max(0.3, Math.min(0.95, hitChance));

      if (!hit) {
        log.push({ text: `${atkName} attacks... MISS!`, type: 'miss', attacker });
        continue;
      }

      // Damage calc
      const baseDmg = atkStats.power * (0.8 + Math.random() * 0.4);
      const defense = defStats.durability * 0.3;
      const isCrit = Math.random() < 0.15;
      let dmg = Math.max(1, Math.round(baseDmg - defense + (Math.random() * 5)));
      if (isCrit) dmg = Math.round(dmg * 1.8);

      if (attacker === 1) hp2 = Math.max(0, hp2 - dmg);
      else hp1 = Math.max(0, hp1 - dmg);

      const logEntry = {
        text: `${atkName} hits ${defName} for ${dmg} damage${isCrit ? ' ⚡CRITICAL!' : ''}`,
        type: isCrit ? 'crit' : 'hit',
        attacker,
        dmg,
        hp1: Math.round(hp1),
        hp2: Math.round(hp2),
        hp1Pct: hp1 / maxHp1,
        hp2Pct: hp2 / maxHp2
      };
      log.push(logEntry);
    }
  }

  const winner = hp1 > 0 ? 1 : (hp2 > 0 ? 2 : 0);
  const scrap = winner === 1 ? Math.round(s2.power * 2 + 20) : (winner === 2 ? Math.round(s1.power * 2 + 20) : 10);

  log.push({
    text: winner === 0 ? '💥 DRAW!' : `🏆 ${winner === 1 ? name1 : name2} WINS!`,
    type: 'result',
    winner
  });

  return { log, winner, scrap, finalHp1: hp1, finalHp2: hp2, maxHp1, maxHp2 };
}
