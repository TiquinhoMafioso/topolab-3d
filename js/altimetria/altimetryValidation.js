/**
 * AltimetryValidation — Correção e diagnóstico específico dos 4 tipos de missão da Fase 02:
 * `nivelamento`, `farol_altura`, `farol_cota` e `farol_completo` (Reforma do Farol — 2 campos).
 */

const DEG = Math.PI / 180;
const fmtBR = (v, d = 2) => Number(v).toFixed(d).replace('.', ',');

function diagnoseHeight(submittedH, truth, { fs, fi, zDeg }) {
  const targetH = truth.mission.targetH;
  const err = Math.abs(submittedH - targetH);
  if (err <= 0.45) {
    return { ok: true, err, code: 'aprovado', msg: `Altura H = ${fmtBR(targetH)} m (erro ${Math.round(err * 100)} cm).` };
  }
  const sinZ = Math.sin(zDeg * DEG);
  if (sinZ > 0.2 && sinZ < 0.96) {
    if (Math.abs(submittedH - targetH / (sinZ * sinZ)) <= 0.65) {
      return { ok: false, err, code: 'sem_sen2', msg: 'Esqueceu de multiplicar por sen²(Z) em Dₕ = 100·(FS−FI)·sen²(Z).' };
    }
    if (Math.abs(submittedH - targetH / sinZ) <= 0.65) {
      return { ok: false, err, code: 'sem_quadrado_sen', msg: 'Você usou sen(Z) simples — lembre de elevar ao quadrado: sen²(Z)!' };
    }
  }
  const baseY = truth.mission.lighthouse?.baseY ?? 2.1;
  const topY = baseY + targetH;
  const eyeY = truth.station ? truth.station.y + truth.hi : baseY + 1.0;
  const hTop = Math.abs(topY - eyeY), hBot = Math.abs(baseY - eyeY);
  if (eyeY > topY) {
    if (submittedH < 0 && Math.abs(Math.abs(submittedH) - targetH) <= 0.65) {
      return { ok: false, err, code: 'subtracao_invertida', msg: 'Altura negativa! Acima do topo do Farol (Z₁ > 90° e Z₂ > 90°), faça H = d_base − d_topo.' };
    }
    if (hTop > 0.45 && Math.abs(submittedH - (hBot + hTop)) <= 0.65) {
      return { ok: false, err, code: 'triangulos_invertidos', msg: 'Você somou os 2 triângulos em vez de subtrair (estação acima do topo: H = d_base − d_topo).' };
    }
  } else if (eyeY < baseY) {
    if (hBot > 0.45 && Math.abs(submittedH - (hTop + hBot)) <= 0.65) {
      return { ok: false, err, code: 'triangulos_invertidos', msg: 'Você somou os 2 triângulos em vez de subtrair (estação abaixo da base: H = h_topo − h_base).' };
    }
  } else if (hBot > 0.45 && Math.abs(submittedH - Math.abs(hTop - hBot)) <= 0.65) {
    return { ok: false, err, code: 'triangulos_invertidos', msg: 'Você subtraiu os 2 triângulos em vez de somar (estação entre base e topo: H = h₁ + h₂).' };
  }
  if (Math.abs(submittedH * 100 - targetH) <= 0.8 || Math.abs(submittedH / 100 - targetH) <= 0.8) {
    return { ok: false, err, code: 'sem_constante_k', msg: 'Confira a constante estadimétrica K = 100 em Dₕ = 100·(FS−FI)·sen²(Z).' };
  }
  if (Number.isFinite(fs) && Number.isFinite(fi) && fi > fs) {
    return { ok: false, err, code: 'fios_invertidos', msg: 'FI ficou maior que FS — o Fio Superior (FS) lê o valor mais alto da Mira.' };
  }
  return { ok: false, err, code: 'erro_taqueometria', msg: `Diferença de ${fmtBR(err)} m na Altura H. Revise Dₕ = 100·(FS−FI)·sen²(Z) e as visadas Z₁ (topo) e Z₂ (base).` };
}

function diagnoseCotaFarol(submittedCota, truth, { fm, zDeg }) {
  const targetCota = truth.mission.cotaFarol;
  const rn = truth.mission.rn;
  const err = Math.abs(submittedCota - targetCota);
  if (err <= 0.40) {
    return { ok: true, err, code: 'aprovado', msg: `Cota da base = ${fmtBR(targetCota)} m (erro ${Math.round(err * 100)} cm).` };
  }
  const hi = truth.hi || 1.5;
  const fmRef = Number.isFinite(fm) ? fm : 1.8;
  const dhVert = (truth.mission.lighthouse?.baseY ?? 2.1) - ((rn?.y ?? 0) + hi) + fmRef;
  if (Math.abs(submittedCota - (targetCota - hi)) <= 0.55) {
    return { ok: false, err, code: 'esqueceu_hi', msg: 'Esqueceu de somar a altura do aparelho (hᵢ) medida com [T] na fórmula: Cota = Cota RN + hᵢ + Δh − FM.' };
  }
  if (Math.abs(submittedCota - (targetCota + fmRef)) <= 0.55) {
    return { ok: false, err, code: 'esqueceu_fm', msg: 'Esqueceu de subtrair o Fio Médio (FM) lido na Mira Falante!' };
  }
  const wrongSign = (rn?.cota ?? 100) + hi - dhVert - fmRef;
  if (Math.abs(dhVert) > 0.8 && Math.abs(submittedCota - wrongSign) <= 0.65) {
    return { ok: false, err, code: 'sinal_dh_invertido', msg: 'Sinal de Δh invertido! Quando Z > 90° (visada para baixo), Δh é negativo (−); quando Z < 90°, Δh é positivo (+).' };
  }
  if (truth.station && rn && Math.abs(truth.station.y - rn.y) > 0.12) {
    return { ok: false, err, code: 'fora_da_rn', msg: 'Seu tripé não está no mesmo terraço/nível do Marco RN verde! Monte o tripé no platô da RN para transportar a cota.' };
  }
  const sinZ = Math.sin(zDeg * DEG);
  if (sinZ > 0.2 && sinZ < 0.96 && Math.abs(submittedCota - ((rn?.cota ?? 100) + hi + dhVert / (sinZ * sinZ) - fmRef)) <= 0.7) {
    return { ok: false, err, code: 'sem_sen2', msg: 'Esqueceu de multiplicar por sen²(Z) ao calcular Dₕ antes de obter Δh!' };
  }
  return { ok: false, err, code: 'erro_cota_farol', msg: `Diferença de ${fmtBR(err)} m na Cota. Use Cota = Cota RN (${fmtBR(rn?.cota ?? 100)} m) + hᵢ + Δh − FM.` };
}

function diagnoseNivelamento(submittedCota, truth) {
  const { cotaB, deltaH, cotaA } = truth.mission;
  const err = Math.abs(submittedCota - cotaB);
  if (err <= 0.12) {
    return { ok: true, err, code: 'aprovado', msg: `Nivelamento aprovado! Cota B real = ${fmtBR(cotaB)} m (Δh = ${deltaH >= 0 ? '+' : ''}${fmtBR(deltaH)} m, erro ${Math.round(err * 100)} cm).` };
  }
  if (Math.abs(deltaH) > 0.35 && Math.abs(submittedCota - (cotaA - deltaH)) <= 0.22) {
    return { ok: false, err, code: 'vante_menos_re', msg: 'Você inverteu Vante − Ré em vez de Ré − Vante! O sinal de Δh ficou trocado.' };
  }
  if (Math.abs(submittedCota - deltaH) <= 0.22) {
    return { ok: false, err, code: 'esqueceu_cota_a', msg: `Você digitou apenas o desnível Δh — some à Cota A (${fmtBR(cotaA)} m) para entregar a Cota B!` };
  }
  if (Math.abs(err - 0.1) <= 0.03 || Math.abs(err - 1.0) <= 0.05) {
    return { ok: false, err, code: 'erro_leitura_mira', msg: 'Quase lá! Reconfira os decímetros/metros na régua da Mira Falante (blocos pretos = metros pares, vermelhos = ímpares).' };
  }
  return { ok: false, err, code: 'erro_nivelamento', msg: `Diferença de ${fmtBR(err)} m. Confirme Nível Óptico (Z = 90°), leia Ré em A e Vante em B, e aplique Cota B = ${fmtBR(cotaA)} + (ΣRé − ΣVante).` };
}

export function validateAltimetryReport({ mission, truth, val1, val2, fs, fm, fi, zDeg }) {
  const kind = mission.missionKind || (mission.mode === 'nivelamento' ? 'nivelamento' : 'farol_altura');
  const notes = { fs, fm, fi, zDeg: Number.isFinite(zDeg) ? zDeg : truth.zMiraDeg };

  if (kind === 'nivelamento') {
    const r = diagnoseNivelamento(val1, truth);
    const rank = r.err <= 0.025 ? 'S' : r.err <= 0.07 ? 'A' : 'B';
    return { ...r, targetVal: mission.cotaB, submittedVal: val1, rank };
  }
  if (kind === 'farol_altura') {
    const r = diagnoseHeight(val1, truth, notes);
    const rank = r.err <= 0.10 ? 'S' : r.err <= 0.25 ? 'A' : 'B';
    return { ...r, targetVal: mission.targetH, submittedVal: val1, rank };
  }
  if (kind === 'farol_cota') {
    const r = diagnoseCotaFarol(val1, truth, notes);
    const rank = r.err <= 0.10 ? 'S' : r.err <= 0.24 ? 'A' : 'B';
    return { ...r, targetVal: mission.cotaFarol, submittedVal: val1, rank };
  }

  // `farol_completo`: val1 = Cota da base, val2 = Altura H
  const rCota = diagnoseCotaFarol(val1, truth, notes);
  const rH = diagnoseHeight(val2, truth, notes);
  const avgErr = (rCota.err + rH.err) * 0.5;
  const rank = Math.max(rCota.err, rH.err) <= 0.12 ? 'S' : Math.max(rCota.err, rH.err) <= 0.26 ? 'A' : 'B';
  if (rCota.ok && rH.ok) {
    return { ok: true, err: avgErr, code: 'aprovado', rank, targetVal: mission.targetH, submittedVal: val2, msg: `Serviço Completo aprovado! ${rCota.msg} · ${rH.msg}` };
  }
  if (rH.ok && !rCota.ok) {
    return { ok: false, err: rCota.err, code: rCota.code, rank, targetVal: mission.cotaFarol, submittedVal: val1, msg: `Altura H aprovada ✓, mas revise a Cota da base: ${rCota.msg}` };
  }
  if (rCota.ok && !rH.ok) {
    return { ok: false, err: rH.err, code: rH.code, rank, targetVal: mission.targetH, submittedVal: val2, msg: `Cota da base aprovada ✓, mas revise a Altura H: ${rH.msg}` };
  }
  return { ok: false, err: avgErr, code: 'erro_completo', rank, targetVal: mission.targetH, submittedVal: val2, msg: `Revise os dois valores — Cota: ${rCota.msg} | Altura: ${rH.msg}` };
}
