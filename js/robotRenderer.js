import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { getPartById, PART_TYPES } from './parts.js';

export class RobotRenderer {
  constructor(container, opts = {}) {
    this.container = container;
    this.width = container.clientWidth;
    this.height = container.clientHeight;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(50, this.width / this.height, 0.1, 100);
    this.camera.position.set(0, 2, 5);
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setSize(this.width, this.height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    container.appendChild(this.renderer.domElement);

    // Controls
    if (!opts.noControls) {
      this.controls = new OrbitControls(this.camera, this.renderer.domElement);
      this.controls.enableDamping = true;
      this.controls.dampingFactor = 0.08;
      this.controls.target.set(0, 1.2, 0);
      this.controls.minDistance = 3;
      this.controls.maxDistance = 10;
    }

    // Lights
    const amb = new THREE.AmbientLight(0x404060, 0.8);
    this.scene.add(amb);
    const dir = new THREE.DirectionalLight(0xffffff, 1.2);
    dir.position.set(3, 5, 4);
    dir.castShadow = true;
    this.scene.add(dir);
    const rim = new THREE.PointLight(0xFF4444, 0.6, 10);
    rim.position.set(-3, 3, -2);
    this.scene.add(rim);
    const fill = new THREE.PointLight(0x00AAFF, 0.4, 10);
    fill.position.set(2, 1, 3);
    this.scene.add(fill);

    // Ground
    if (!opts.noGround) {
      const ground = new THREE.Mesh(
        new THREE.CircleGeometry(4, 32),
        new THREE.MeshStandardMaterial({ color: 0x1a1a2e, metalness: 0.8, roughness: 0.3 })
      );
      ground.rotation.x = -Math.PI / 2;
      ground.receiveShadow = true;
      this.scene.add(ground);
      // Grid
      const grid = new THREE.GridHelper(8, 16, 0xFF4444, 0x333355);
      grid.position.y = 0.01;
      this.scene.add(grid);
    }

    this.robotGroup = new THREE.Group();
    this.scene.add(this.robotGroup);
    this.animId = null;
    this.damage = 0; // 0 to 1
    this.sparks = [];
    this.animate();
  }

  buildRobot(build, primaryColor = '#FF4444', secondaryColor = '#444444') {
    while (this.robotGroup.children.length) this.robotGroup.remove(this.robotGroup.children[0]);
    const pc = new THREE.Color(primaryColor);
    const sc = new THREE.Color(secondaryColor);
    const matP = new THREE.MeshStandardMaterial({ color: pc, metalness: 0.7, roughness: 0.3 });
    const matS = new THREE.MeshStandardMaterial({ color: sc, metalness: 0.6, roughness: 0.4 });
    const matGlow = new THREE.MeshStandardMaterial({ color: 0xFF4444, emissive: 0xFF2222, emissiveIntensity: 0.5, metalness: 0.8 });
    const matEye = new THREE.MeshStandardMaterial({ color: 0x00FFAA, emissive: 0x00FF88, emissiveIntensity: 1.0 });

    // Legs
    const legsId = build.legs_id || 'legs_basic';
    const legsPart = getPartById(legsId);
    let legsH = 0.6;
    if (legsId.includes('treads')) {
      const treadL = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.3, 0.9), matS);
      treadL.position.set(-0.45, 0.15, 0);
      const treadR = treadL.clone();
      treadR.position.set(0.45, 0.15, 0);
      this.robotGroup.add(treadL, treadR);
      // Wheels on treads
      for (let z = -0.3; z <= 0.3; z += 0.3) {
        for (let x of [-0.45, 0.45]) {
          const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.08, 12), matP);
          wheel.rotation.z = Math.PI / 2;
          wheel.position.set(x, 0.12, z);
          this.robotGroup.add(wheel);
        }
      }
      legsH = 0.3;
    } else if (legsId.includes('wheels')) {
      for (let x of [-0.35, 0.35]) {
        for (let z of [-0.2, 0.2]) {
          const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.1, 16), matS);
          wheel.rotation.z = Math.PI / 2;
          wheel.position.set(x, 0.18, z);
          this.robotGroup.add(wheel);
        }
      }
      const axle = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.1, 0.1), matP);
      axle.position.set(0, 0.18, 0);
      this.robotGroup.add(axle);
      legsH = 0.36;
    } else if (legsId.includes('hover')) {
      const hover = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.5, 0.2, 16), matP);
      hover.position.set(0, 0.1, 0);
      this.robotGroup.add(hover);
      const glow = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.05, 16),
        new THREE.MeshStandardMaterial({ color: 0x00AAFF, emissive: 0x0088FF, emissiveIntensity: 1, transparent: true, opacity: 0.7 }));
      glow.position.set(0, 0.02, 0);
      this.robotGroup.add(glow);
      legsH = 0.2;
    } else if (legsId.includes('spider')) {
      for (let i = 0; i < 4; i++) {
        const angle = (i / 4) * Math.PI * 2 + Math.PI / 4;
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.7, 6), matS);
        leg.position.set(Math.cos(angle) * 0.35, 0.35, Math.sin(angle) * 0.35);
        leg.rotation.z = Math.cos(angle) * 0.4;
        leg.rotation.x = -Math.sin(angle) * 0.4;
        this.robotGroup.add(leg);
        const foot = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), matP);
        foot.position.set(Math.cos(angle) * 0.55, 0.05, Math.sin(angle) * 0.55);
        this.robotGroup.add(foot);
      }
      legsH = 0.7;
    } else if (legsId.includes('mech')) {
      for (let x of [-0.3, 0.3]) {
        const upper = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.4, 0.15), matP);
        upper.position.set(x, 0.5, 0);
        const lower = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.35, 0.12), matS);
        lower.position.set(x, 0.18, 0.05);
        const foot = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.08, 0.3), matP);
        foot.position.set(x, 0.04, 0.05);
        this.robotGroup.add(upper, lower, foot);
      }
      legsH = 0.7;
    } else {
      for (let x of [-0.25, 0.25]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.5, 0.15), matS);
        leg.position.set(x, 0.35, 0);
        const foot = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 0.25), matP);
        foot.position.set(x, 0.04, 0.03);
        this.robotGroup.add(leg, foot);
      }
      legsH = 0.6;
    }

    // Torso
    const torsoY = legsH + 0.35;
    const torsoId = build.torso_id || 'torso_basic';
    let torsoW = 0.7, torsoH = 0.5;
    if (torsoId.includes('titan')) { torsoW = 0.9; torsoH = 0.6; }
    if (torsoId.includes('nano')) { torsoW = 0.6; torsoH = 0.45; }
    const torso = new THREE.Mesh(new THREE.BoxGeometry(torsoW, torsoH, 0.4), matP);
    torso.position.set(0, torsoY, 0);
    torso.castShadow = true;
    this.robotGroup.add(torso);
    // Chest detail
    const chest = new THREE.Mesh(new THREE.BoxGeometry(torsoW * 0.5, torsoH * 0.4, 0.05),
      torsoId.includes('reactor') ? matGlow : matS);
    chest.position.set(0, torsoY, 0.23);
    this.robotGroup.add(chest);

    // Arms
    const armY = torsoY + 0.1;
    const buildArm = (side, partId) => {
      const xDir = side === 'left' ? -1 : 1;
      const xPos = xDir * (torsoW / 2 + 0.12);
      // Shoulder
      const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 12), matS);
      shoulder.position.set(xPos, armY, 0);
      this.robotGroup.add(shoulder);
      // Upper arm
      const upper = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.35, 0.12), matP);
      upper.position.set(xPos, armY - 0.25, 0);
      this.robotGroup.add(upper);
      // Hand/weapon attachment
      let handGeo;
      if (partId?.includes('claw')) handGeo = new THREE.ConeGeometry(0.1, 0.2, 5);
      else if (partId?.includes('cannon') || partId?.includes('plasma')) handGeo = new THREE.CylinderGeometry(0.06, 0.1, 0.25, 8);
      else if (partId?.includes('blade')) handGeo = new THREE.BoxGeometry(0.04, 0.3, 0.12);
      else if (partId?.includes('shield')) handGeo = new THREE.BoxGeometry(0.04, 0.3, 0.25);
      else if (partId?.includes('hammer')) handGeo = new THREE.BoxGeometry(0.18, 0.18, 0.18);
      else if (partId?.includes('beam')) handGeo = new THREE.SphereGeometry(0.1, 12, 12);
      else handGeo = new THREE.BoxGeometry(0.1, 0.1, 0.1);
      const handMat = partId?.includes('shield') ? matS : (partId?.includes('beam') || partId?.includes('plasma') ? matGlow : matP);
      const hand = new THREE.Mesh(handGeo, handMat);
      hand.position.set(xPos, armY - 0.5, 0);
      this.robotGroup.add(hand);
    };
    buildArm('left', build.left_arm_id);
    buildArm('right', build.right_arm_id);

    // Head
    const headY = torsoY + torsoH / 2 + 0.2;
    const headId = build.head_id || 'head_basic';
    let headGeo;
    if (headId.includes('skull')) headGeo = new THREE.SphereGeometry(0.22, 12, 12);
    else if (headId.includes('alien')) headGeo = new THREE.SphereGeometry(0.25, 12, 10);
    else headGeo = new THREE.BoxGeometry(0.35, 0.3, 0.3);
    const head = new THREE.Mesh(headGeo, matP);
    head.position.set(0, headY, 0);
    head.castShadow = true;
    this.robotGroup.add(head);
    // Eyes
    for (let x of [-0.08, 0.08]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), matEye);
      eye.position.set(x, headY + 0.02, 0.16);
      this.robotGroup.add(eye);
    }
    // Crown/antenna
    if (headId.includes('crown')) {
      const crown = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.15, 5),
        new THREE.MeshStandardMaterial({ color: 0xFFD700, emissive: 0xFFAA00, emissiveIntensity: 0.3, metalness: 0.9 }));
      crown.position.set(0, headY + 0.22, 0);
      this.robotGroup.add(crown);
    } else if (headId.includes('sensor')) {
      const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.2, 6), matS);
      ant.position.set(0, headY + 0.22, 0);
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 8), matGlow);
      tip.position.set(0, headY + 0.34, 0);
      this.robotGroup.add(ant, tip);
    }

    // Weapon (held in right hand area)
    const wpnId = build.weapon_id || 'wpn_fists';
    if (wpnId !== 'wpn_fists') {
      const wpnX = torsoW / 2 + 0.12;
      let wpnGeo;
      if (wpnId.includes('sword')) wpnGeo = new THREE.BoxGeometry(0.04, 0.5, 0.08);
      else if (wpnId.includes('axe')) wpnGeo = new THREE.BoxGeometry(0.2, 0.4, 0.04);
      else if (wpnId.includes('cannon') || wpnId.includes('railgun')) wpnGeo = new THREE.CylinderGeometry(0.05, 0.08, 0.5, 8);
      else if (wpnId.includes('nova')) wpnGeo = new THREE.SphereGeometry(0.15, 12, 12);
      else wpnGeo = new THREE.BoxGeometry(0.1, 0.3, 0.1);
      const wpnMat = wpnId.includes('nova') ? matGlow : matS;
      const wpn = new THREE.Mesh(wpnGeo, wpnMat);
      wpn.position.set(wpnX, armY - 0.55, 0.15);
      this.robotGroup.add(wpn);
    }

    // Accessory visual
    const accId = build.accessory_id || 'acc_none';
    if (accId.includes('booster')) {
      const boost = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.06, 0.15, 8),
        new THREE.MeshStandardMaterial({ color: 0xFFAA00, emissive: 0xFF8800, emissiveIntensity: 0.6 }));
      boost.position.set(0, torsoY - 0.1, -0.25);
      this.robotGroup.add(boost);
    } else if (accId.includes('shield_gen')) {
      const sg = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.02, 8, 24),
        new THREE.MeshStandardMaterial({ color: 0x00AAFF, emissive: 0x0066FF, emissiveIntensity: 0.4, transparent: true, opacity: 0.4 }));
      sg.position.set(0, torsoY, 0);
      this.robotGroup.add(sg);
    }
  }

  setDamage(pct) {
    this.damage = Math.max(0, Math.min(1, pct));
    // Darken/redden materials based on damage
    this.robotGroup.traverse(child => {
      if (child.isMesh && child.material && !child.material._isGlow) {
        const d = this.damage;
        if (d > 0.5) child.material.emissive = new THREE.Color(0.3 * d, 0, 0);
      }
    });
  }

  createSparks(worldPos) {
    const count = 12;
    for (let i = 0; i < count; i++) {
      const geo = new THREE.SphereGeometry(0.03, 4, 4);
      const mat = new THREE.MeshBasicMaterial({ color: Math.random() > 0.5 ? 0xFFAA00 : 0xFF4444 });
      const spark = new THREE.Mesh(geo, mat);
      spark.position.copy(worldPos || new THREE.Vector3(0, 1.5, 0));
      spark.userData.vel = new THREE.Vector3(
        (Math.random() - 0.5) * 0.15,
        Math.random() * 0.12,
        (Math.random() - 0.5) * 0.15
      );
      spark.userData.life = 1.0;
      this.scene.add(spark);
      this.sparks.push(spark);
    }
  }

  animate() {
    this.animId = requestAnimationFrame(() => this.animate());
    // Gentle bob
    if (this.robotGroup.children.length) {
      this.robotGroup.position.y = Math.sin(Date.now() * 0.002) * 0.03;
    }
    // Update sparks
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.position.add(s.userData.vel);
      s.userData.vel.y -= 0.005;
      s.userData.life -= 0.03;
      s.scale.setScalar(s.userData.life);
      if (s.userData.life <= 0) {
        this.scene.remove(s);
        this.sparks.splice(i, 1);
      }
    }
    this.controls?.update();
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    cancelAnimationFrame(this.animId);
    this.renderer.dispose();
    this.controls?.dispose();
    if (this.renderer.domElement.parentNode) {
      this.renderer.domElement.parentNode.removeChild(this.renderer.domElement);
    }
  }

  resize() {
    this.width = this.container.clientWidth;
    this.height = this.container.clientHeight;
    this.camera.aspect = this.width / this.height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(this.width, this.height);
  }
}
