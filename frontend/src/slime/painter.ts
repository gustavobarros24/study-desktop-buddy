import type { SlimeCharacter } from './character';
import {
  anchoredMatrix,
  closedCurve,
  closedEyeShape,
  eyeShape,
  fixed,
  matrix,
  mouthShape,
  ribbon,
  selectArc,
} from './contours';
import { clamp } from './math';
import { MOTES, paintMote } from './motes';
import type { Affine } from './softBody';

const CLOSED_BELOW = 0.14;
const EYE_SPACING = 27;

export interface SlimePainter {
  paint(alpha: number, lift: number): void;
}

const setOpacity = (element: Element, value: number): void =>
  element.setAttribute('opacity', fixed(clamp(value, 0, 1)));

const setTransform = (element: Element, value: string): void =>
  element.setAttribute('transform', value);

export function createSlimePainter(root: SVGSVGElement, character: SlimeCharacter): SlimePainter {
  const { body, pose, gaze } = character;
  const all = (part: string, within: Element = root): Element[] => [
    ...within.querySelectorAll(`[data-part="${part}"]`),
  ];
  const one = (part: string, within: Element = root): Element => {
    const element = within.querySelector(`[data-part="${part}"]`);
    if (!element) throw new Error(`Missing slime part ${part}`);
    return element;
  };

  const contours = all('contour');
  const insides = all('inside');
  const motes = all('mote');
  const cheeks = all('cheek');
  const core = one('core');
  const orb = one('orb');
  const aura = one('aura');
  const shadow = one('shadow');
  const pool = one('pool');
  const satin = one('satin');
  const edgeLight = one('edge-light');
  const face = one('face');
  const mouth = one('mouth');
  const eyes = all('eye').map((group, index) => ({
    side: index === 0 ? -1 : 1,
    group,
    halo: one('eye-halo', group),
    light: one('eye-light', group),
    closed: one('eye-closed', group),
    brow: one('brow', group),
  }));
  const satinArc = selectArc(body.nodes, -2.75, -1.85);
  const edgeArc = selectArc(body.nodes, -0.75, -0.1);

  const paintGlow = (affine: Affine): void => {
    const pulse = 1 + character.breath * 0.1;
    const glow = pose.glow * pulse;
    setTransform(core, `translate(0 -34) scale(${fixed(pulse)})`);
    setOpacity(core, glow);
    setOpacity(orb, 1 - character.emblemAmount);
    setTransform(
      aura,
      `translate(${fixed(affine.e)} ${fixed(affine.f - 74)}) scale(${fixed(0.94 + pulse * 0.06)})`,
    );
    setOpacity(aura, glow);
    setOpacity(pool, glow);
    for (const [index, mote] of MOTES.entries()) {
      const element = motes[index];
      if (element) paintMote(element, mote, character.time, pose.glow);
    }
  };

  const paintShadow = (affine: Affine, lift: number): void => {
    const height = clamp(lift / 90, 0, 1);
    setTransform(
      shadow,
      `translate(${fixed(affine.e * 0.5)} ${fixed(lift + 1)}) scale(${fixed(affine.a * (1 - height * 0.3))} 1)`,
    );
    setOpacity(shadow, 1 - height * 0.55);
  };

  const paintEyes = (): void => {
    const open = pose.open * (1 - character.blink);
    const isClosed = open < CLOSED_BELOW;
    for (const { side, group, halo, light, closed, brow } of eyes) {
      const turn = 1 - Math.max(0, gaze.x * side) * 0.16;
      const halfWidth = pose.eyeWidth * turn * (1 + (1 - open) * 0.12);
      const halfHeight = Math.max(1.6, pose.eyeHeight * open);
      setTransform(
        group,
        `translate(${side * EYE_SPACING} 0) rotate(${fixed(pose.eyeTilt * side)})`,
      );
      light.setAttribute('d', eyeShape(halfWidth, halfHeight, pose.lid, pose.lidSlope * -side));
      setOpacity(light, isClosed ? 0 : 1);
      setOpacity(halo, pose.glow * (0.35 + 0.65 * Math.max(open, 0.5)));
      closed.setAttribute('d', closedEyeShape(pose.arc));
      setOpacity(closed, isClosed ? 1 : 0);
      setTransform(
        brow,
        `translate(0 ${fixed(pose.browY)}) rotate(${fixed(pose.browAngle * -side)})`,
      );
      setOpacity(brow, pose.brow);
    }
  };

  const paintFace = (affine: Affine): void => {
    const anchor = { x: 0, y: -86 - character.emblemAmount * 5 };
    setTransform(face, anchoredMatrix(affine, anchor, 0.6, { x: gaze.x * 11, y: gaze.y * 7 }));
    paintEyes();
    for (const cheek of cheeks) setOpacity(cheek, pose.cheek);
    const talk = character.talking ? Math.abs(Math.sin(character.time * 10)) * 4 : 0;
    mouth.setAttribute('d', mouthShape(pose.mouthWidth, pose.mouthCurve, pose.mouthOpen + talk));
    setTransform(mouth, `translate(0 ${fixed(20 + pose.mouthY)})`);
  };

  return {
    paint: (alpha, lift) => {
      body.interpolate(alpha);
      const affine = body.fitAffine();
      const contour = closedCurve(body.nodes.map((node) => node.contour));
      for (const path of contours) path.setAttribute('d', contour);
      for (const inside of insides) setTransform(inside, matrix(affine));
      for (const emblem of all('emblem')) {
        setTransform(emblem, `scale(${fixed(character.emblemAmount)})`);
      }
      satin.setAttribute('d', ribbon(satinArc, 11, 5));
      edgeLight.setAttribute('d', ribbon(edgeArc, 8, 2.6));
      paintGlow(affine);
      paintShadow(affine, lift);
      paintFace(affine);
    },
  };
}
