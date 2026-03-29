// All robot parts with stats
export const PART_TYPES = ['head','torso','left_arm','right_arm','legs','weapon','accessory'];

export const PARTS = {
  head: [
    { id:'head_basic', name:'Basic Visor', emoji:'🤖', power:5, weight:3, durability:8, cost:0, tier:0 },
    { id:'head_sensor', name:'Sensor Array', emoji:'👁️', power:8, weight:4, durability:10, cost:80, tier:1 },
    { id:'head_skull', name:'Skull Helm', emoji:'💀', power:12, weight:6, durability:15, cost:200, tier:2 },
    { id:'head_crown', name:'War Crown', emoji:'👑', power:18, weight:5, durability:20, cost:500, tier:3 },
    { id:'head_alien', name:'Alien Brain', emoji:'👽', power:25, weight:4, durability:18, cost:800, tier:4 },
  ],
  torso: [
    { id:'torso_basic', name:'Tin Frame', emoji:'🫁', power:5, weight:10, durability:15, cost:0, tier:0 },
    { id:'torso_armor', name:'Steel Armor', emoji:'🛡️', power:8, weight:15, durability:25, cost:120, tier:1 },
    { id:'torso_reactor', name:'Reactor Core', emoji:'⚡', power:18, weight:12, durability:20, cost:300, tier:2 },
    { id:'torso_titan', name:'Titan Chassis', emoji:'🏋️', power:22, weight:20, durability:35, cost:600, tier:3 },
    { id:'torso_nano', name:'Nano Shell', emoji:'🔬', power:30, weight:8, durability:30, cost:900, tier:4 },
  ],
  left_arm: [
    { id:'arm_l_basic', name:'Basic Arm', emoji:'🦾', power:4, weight:3, durability:8, cost:0, tier:0 },
    { id:'arm_l_claw', name:'Claw Arm', emoji:'🦀', power:10, weight:5, durability:10, cost:100, tier:1 },
    { id:'arm_l_cannon', name:'Cannon Arm', emoji:'💪', power:16, weight:8, durability:12, cost:250, tier:2 },
    { id:'arm_l_laser', name:'Laser Arm', emoji:'🔫', power:22, weight:6, durability:14, cost:500, tier:3 },
    { id:'arm_l_plasma', name:'Plasma Arm', emoji:'🌟', power:28, weight:7, durability:16, cost:850, tier:4 },
  ],
  right_arm: [
    { id:'arm_r_basic', name:'Basic Arm', emoji:'🦾', power:4, weight:3, durability:8, cost:0, tier:0 },
    { id:'arm_r_shield', name:'Shield Arm', emoji:'🛡️', power:3, weight:6, durability:20, cost:100, tier:1 },
    { id:'arm_r_blade', name:'Blade Arm', emoji:'⚔️', power:18, weight:5, durability:10, cost:280, tier:2 },
    { id:'arm_r_hammer', name:'Hammer Arm', emoji:'🔨', power:24, weight:10, durability:15, cost:520, tier:3 },
    { id:'arm_r_beam', name:'Beam Arm', emoji:'✨', power:30, weight:6, durability:12, cost:880, tier:4 },
  ],
  legs: [
    { id:'legs_basic', name:'Basic Legs', emoji:'🦿', power:3, weight:6, durability:10, cost:0, tier:0 },
    { id:'legs_treads', name:'Tank Treads', emoji:'⛓️', power:5, weight:12, durability:20, cost:100, tier:1 },
    { id:'legs_wheels', name:'Speed Wheels', emoji:'🛞', power:8, weight:5, durability:8, cost:150, tier:1 },
    { id:'legs_hover', name:'Hover Jets', emoji:'🚀', power:15, weight:4, durability:12, cost:400, tier:2 },
    { id:'legs_spider', name:'Spider Legs', emoji:'🕷️', power:20, weight:8, durability:18, cost:600, tier:3 },
    { id:'legs_mech', name:'Mech Walker', emoji:'🦿', power:25, weight:15, durability:25, cost:900, tier:4 },
  ],
  weapon: [
    { id:'wpn_fists', name:'Bare Fists', emoji:'👊', power:5, weight:0, durability:99, cost:0, tier:0 },
    { id:'wpn_sword', name:'Energy Sword', emoji:'⚔️', power:15, weight:4, durability:12, cost:150, tier:1 },
    { id:'wpn_axe', name:'Plasma Axe', emoji:'🪓', power:20, weight:7, durability:15, cost:300, tier:2 },
    { id:'wpn_cannon', name:'Ion Cannon', emoji:'💥', power:25, weight:8, durability:10, cost:500, tier:3 },
    { id:'wpn_railgun', name:'Railgun', emoji:'🔫', power:30, weight:10, durability:8, cost:700, tier:3 },
    { id:'wpn_nova', name:'Nova Blaster', emoji:'🌟', power:35, weight:6, durability:12, cost:1000, tier:4 },
  ],
  accessory: [
    { id:'acc_none', name:'None', emoji:'➖', power:0, weight:0, durability:0, cost:0, tier:0 },
    { id:'acc_booster', name:'Power Booster', emoji:'🔋', power:10, weight:2, durability:5, cost:120, tier:1 },
    { id:'acc_shield_gen', name:'Shield Gen', emoji:'🛡️', power:3, weight:3, durability:15, cost:200, tier:2 },
    { id:'acc_stealth', name:'Stealth Module', emoji:'👤', power:8, weight:1, durability:5, cost:350, tier:2 },
    { id:'acc_overclock', name:'Overclock', emoji:'⚡', power:20, weight:3, durability:3, cost:600, tier:3 },
    { id:'acc_regen', name:'Nano Regen', emoji:'💚', power:5, weight:2, durability:20, cost:800, tier:4 },
  ]
};

export function getPartById(id) {
  for (const type of PART_TYPES) {
    const p = PARTS[type].find(x => x.id === id);
    if (p) return { ...p, type };
  }
  return null;
}

export function calcRobotStats(build) {
  let power = 0, weight = 0, durability = 0;
  for (const type of PART_TYPES) {
    const pid = build[type + '_id'] || build[type];
    const part = getPartById(pid);
    if (part) { power += part.power; weight += part.weight; durability += part.durability; }
  }
  return { power, weight, durability };
}

export const STARTER_BUILD = {
  head_id: 'head_basic',
  torso_id: 'torso_basic',
  left_arm_id: 'arm_l_basic',
  right_arm_id: 'arm_r_basic',
  legs_id: 'legs_basic',
  weapon_id: 'wpn_fists',
  accessory_id: 'acc_none'
};

// AI bots for computer battles
export const AI_BOTS = {
  easy: {
    name: 'Scrapbot MK-I', emoji: '🤖',
    head_id:'head_basic', torso_id:'torso_basic', left_arm_id:'arm_l_basic',
    right_arm_id:'arm_r_basic', legs_id:'legs_basic', weapon_id:'wpn_sword', accessory_id:'acc_none'
  },
  medium: {
    name: 'Iron Sentinel', emoji: '⚙️',
    head_id:'head_sensor', torso_id:'torso_armor', left_arm_id:'arm_l_claw',
    right_arm_id:'arm_r_blade', legs_id:'legs_treads', weapon_id:'wpn_axe', accessory_id:'acc_booster'
  },
  hard: {
    name: 'Omega Destroyer', emoji: '💀',
    head_id:'head_crown', torso_id:'torso_titan', left_arm_id:'arm_l_laser',
    right_arm_id:'arm_r_hammer', legs_id:'legs_spider', weapon_id:'wpn_railgun', accessory_id:'acc_overclock'
  }
};
