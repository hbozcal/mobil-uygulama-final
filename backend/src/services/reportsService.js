const { addReport, newId } = require('../store');

const VALID_TARGETS = new Set(['listing', 'response', 'user']);
const REASON_MAX = 500;

function createReport(body, session) {
  const { targetType, targetId, reason } = body || {};
  if (!targetType || !VALID_TARGETS.has(String(targetType))) {
    throw Object.assign(new Error('targetType geçersiz'), { httpStatus: 400 });
  }
  if (!targetId || typeof targetId !== 'string' || !targetId.trim()) {
    throw Object.assign(new Error('targetId gerekli'), { httpStatus: 400 });
  }
  const reasonStr = reason != null ? String(reason).trim() : '';
  if (!reasonStr) {
    throw Object.assign(new Error('reason gerekli'), { httpStatus: 400 });
  }
  if (reasonStr.length > REASON_MAX) {
    throw Object.assign(
      new Error(`reason en fazla ${REASON_MAX} karakter olabilir`),
      { httpStatus: 400 },
    );
  }
  if (!session?.uid) {
    throw Object.assign(new Error('Oturum gerekli'), { httpStatus: 401 });
  }

  const now = Date.now();
  const report = {
    id: newId('rpt'),
    fromUid: session.uid,
    targetType: String(targetType),
    targetId: String(targetId).trim(),
    reason: reasonStr,
    createdAt: now,
  };
  if (session.mahalleId) {
    report.mahalleId = session.mahalleId;
  }

  return addReport(report);
}

module.exports = { createReport, VALID_TARGETS, REASON_MAX };