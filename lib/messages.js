// Two-Way Teacher-Student Messaging & Telex Thread D1 Service
// Strictly ZERO Unicode emojis and ZERO SVG elements anywhere in this module.

import { ensureHubTables } from "./db.js";
import {
  checkPadletContent,
  containsUnicodeEmoji,
  KIND_LANGUAGE_WARNING,
  PENALTY_ERROR_MESSAGE
} from "../public/padlet/padlet-profanity.js";

export const MESSAGE_CLASSES = Object.freeze(["3A", "3B", "3C", "3D", "4A", "4B", "4C", "4D"]);
export const MESSAGE_PENALTY_FINE = 50;
export const MAX_SUBJECT_LENGTH = 120;
export const MAX_MESSAGE_LENGTH = 1500;
export const MAX_REPLY_LENGTH = 500;

const _messageTablesReadyByDb = new WeakMap();

export function isMessageAdminUser(user) {
  const r = String(user?.role || "").trim().toLowerCase();
  const c = String(user?.class || "").trim().toLowerCase();
  return r === "admin" || r === "teacher" || c === "staff";
}

export async function ensureMessageTables(db) {
  if (_messageTablesReadyByDb.get(db) === true) return;
  const existing = _messageTablesReadyByDb.get(db);
  if (existing && typeof existing.then === "function") return existing;

  const promise = _runEnsureMessageTables(db)
    .then(() => {
      _messageTablesReadyByDb.set(db, true);
    })
    .catch((err) => {
      _messageTablesReadyByDb.delete(db);
      throw err;
    });
  _messageTablesReadyByDb.set(db, promise);
  return promise;
}

async function _runEnsureMessageTables(db) {
  await ensureHubTables(db);
  const check = await db
    .prepare(
      "SELECT COUNT(*) AS cnt FROM sqlite_master WHERE type = 'table' AND name IN ('teacher_messages', 'teacher_message_reads', 'teacher_message_replies')"
    )
    .first();

  if ((check?.cnt ?? 0) < 3) {
    await db.batch([
      db.prepare(`
        CREATE TABLE IF NOT EXISTS teacher_messages (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          sender_login_id TEXT NOT NULL,
          sender_name TEXT NOT NULL,
          target_type TEXT NOT NULL DEFAULT 'class',
          target_value TEXT NOT NULL DEFAULT '',
          subject TEXT NOT NULL,
          body_text TEXT NOT NULL,
          allow_replies INTEGER NOT NULL DEFAULT 1,
          created_ms INTEGER NOT NULL
        )
      `),
      db.prepare(`
        CREATE TABLE IF NOT EXISTS teacher_message_reads (
          message_id INTEGER NOT NULL,
          login_id TEXT NOT NULL,
          read_ms INTEGER NOT NULL,
          PRIMARY KEY (message_id, login_id)
        )
      `),
      db.prepare(`
        CREATE TABLE IF NOT EXISTS teacher_message_replies (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          message_id INTEGER NOT NULL,
          student_login_id TEXT NOT NULL,
          sender_login_id TEXT NOT NULL,
          sender_name TEXT NOT NULL,
          sender_class TEXT NOT NULL DEFAULT '',
          sender_role TEXT NOT NULL DEFAULT 'student',
          body_text TEXT NOT NULL,
          is_read_by_admin INTEGER NOT NULL DEFAULT 0,
          is_read_by_student INTEGER NOT NULL DEFAULT 1,
          created_ms INTEGER NOT NULL
        )
      `),
      db.prepare(
        "CREATE INDEX IF NOT EXISTS idx_teacher_messages_created_ms ON teacher_messages (created_ms DESC)"
      ),
      db.prepare(
        "CREATE INDEX IF NOT EXISTS idx_teacher_messages_target_ms ON teacher_messages (target_type, target_value, created_ms DESC)"
      ),
      db.prepare(
        "CREATE INDEX IF NOT EXISTS idx_teacher_message_reads_login ON teacher_message_reads (login_id, message_id)"
      ),
      db.prepare(
        "CREATE INDEX IF NOT EXISTS idx_teacher_msg_replies_admin_unread ON teacher_message_replies (is_read_by_admin, created_ms DESC)"
      ),
      db.prepare(
        "CREATE INDEX IF NOT EXISTS idx_teacher_msg_replies_msg_student ON teacher_message_replies (message_id, student_login_id, created_ms ASC)"
      )
    ]);
  }
}

export function canUserAccessMessage(user, msg) {
  if (!user || !msg) return false;
  if (isMessageAdminUser(user)) return true;

  const targetType = String(msg.target_type || "").trim().toLowerCase();
  const targetVal = String(msg.target_value || "").trim();
  if (targetType === "all") return true;
  if (targetType === "class") {
    return targetVal.toUpperCase() === String(user.class || "").trim().toUpperCase();
  }
  if (targetType === "student") {
    return targetVal.toLowerCase() === String(user.login_id || "").trim().toLowerCase();
  }
  return false;
}

export function formatAudienceBadge(targetType, targetValue) {
  const t = String(targetType || "").trim().toLowerCase();
  const v = String(targetValue || "").trim();
  if (t === "all") return "All Students";
  if (t === "class") return `Class ${v.toUpperCase()}`;
  return "Personal";
}

function formatStudentLabel(cls, num, name, loginId) {
  const cleanCls = String(cls || "").trim().toUpperCase();
  const cleanNum = num !== null && num !== undefined && String(num).trim() !== "" ? String(num).trim() : "";
  const cleanName = String(name || "").trim();
  const prefix = cleanCls && cleanNum ? `${cleanCls} No. ${cleanNum}` : cleanCls || String(loginId || "");
  if (cleanName && prefix && cleanName !== prefix) {
    return `${prefix} - ${cleanName}`;
  }
  return cleanName || prefix || String(loginId || "Student");
}

function formatMessageRow(row, isAdmin = false) {
  if (!row) return null;
  const allowReplies = Number(row.allow_replies) === 0 ? 0 : 1;
  const targetType = String(row.target_type || "class").trim().toLowerCase();
  const targetValue = String(row.target_value || "").trim();
  const audienceLabel = formatAudienceBadge(targetType, targetValue);

  let targetDetail = audienceLabel;
  if (isAdmin && targetType === "student") {
    if (row.target_student_name || row.target_student_class) {
      targetDetail = `Personal (${formatStudentLabel(
        row.target_student_class,
        row.target_student_number,
        row.target_student_name,
        targetValue
      )})`;
    } else if (targetValue) {
      targetDetail = `Personal (${targetValue})`;
    }
  }

  const base = {
    id: Number(row.id),
    sender_login_id: String(row.sender_login_id || ""),
    sender_name: String(row.sender_name || "Teacher"),
    target_type: targetType,
    target_value: targetValue,
    audience_label: audienceLabel,
    target_detail: targetDetail,
    subject: String(row.subject || ""),
    body_text: String(row.body_text || ""),
    allow_replies: allowReplies,
    created_ms: Number(row.created_ms) || 0,
    reply_count: Number(row.reply_count) || 0,
    unread_reply_count: Number(row.unread_reply_count) || 0
  };

  if (isAdmin) {
    base.read_count = Number(row.read_count) || 0;
    base.student_reply_count = Number(row.student_reply_count ?? row.reply_count) || 0;
    base.is_read = 1;
    base.has_unread = base.unread_reply_count > 0;
  } else {
    base.is_read = Number(row.is_read) === 1 ? 1 : 0;
    base.has_unread = base.is_read === 0 || base.unread_reply_count > 0;
  }
  return base;
}

function formatReplyRow(row) {
  if (!row) return null;
  const roleRaw = String(row.sender_role || "student").trim().toLowerCase();
  const normalizedRole = roleRaw === "admin" || roleRaw === "teacher" ? "admin" : "student";
  return {
    id: Number(row.id),
    message_id: Number(row.message_id),
    student_login_id: String(row.student_login_id || ""),
    sender_login_id: String(row.sender_login_id || ""),
    sender_name: String(row.sender_name || ""),
    sender_class: String(row.sender_class || ""),
    sender_role: normalizedRole,
    body_text: String(row.body_text || ""),
    is_read_by_admin: Number(row.is_read_by_admin) === 1 ? 1 : 0,
    is_read_by_student: Number(row.is_read_by_student) === 1 ? 1 : 0,
    created_ms: Number(row.created_ms) || 0
  };
}

function buildViewerPayload(user) {
  const isAdmin = isMessageAdminUser(user);
  return {
    login_id: String(user.login_id || ""),
    display_name: String(user.display_name || user.full_name || user.login_id || ""),
    class: String(user.class || ""),
    class_number: user.class_number ?? "",
    role: isAdmin ? "admin" : "student",
    points: Math.max(0, Number(user.points ?? 0))
  };
}

export async function listMessages(db, user, { includeStudents = true } = {}) {
  await ensureMessageTables(db);
  const isAdmin = isMessageAdminUser(user);

  if (isAdmin) {
    const queries = [
      db.prepare(`
        WITH latest AS (
          SELECT * FROM teacher_messages ORDER BY created_ms DESC LIMIT 60
        )
        SELECT
          m.id,
          m.sender_login_id,
          m.sender_name,
          m.target_type,
          m.target_value,
          m.subject,
          m.body_text,
          m.allow_replies,
          m.created_ms,
          u.display_name AS target_student_name,
          u.class AS target_student_class,
          u.class_number AS target_student_number,
          (
            SELECT COUNT(*)
            FROM teacher_message_reads r
            WHERE r.message_id = m.id
          ) AS read_count,
          (
            SELECT COUNT(*)
            FROM teacher_message_replies rep
            WHERE rep.message_id = m.id
          ) AS reply_count,
          (
            SELECT COUNT(*)
            FROM teacher_message_replies rep
            WHERE rep.message_id = m.id AND rep.sender_role = 'student'
          ) AS student_reply_count,
          (
            SELECT COUNT(*)
            FROM teacher_message_replies rep
            WHERE rep.message_id = m.id AND rep.is_read_by_admin = 0
          ) AS unread_reply_count
        FROM latest m
        LEFT JOIN users u
          ON m.target_type = 'student' AND LOWER(u.login_id) = LOWER(m.target_value)
        ORDER BY m.created_ms DESC, m.id DESC
      `),
      db.prepare("SELECT COUNT(*) AS cnt FROM teacher_message_replies WHERE is_read_by_admin = 0")
    ];

    if (includeStudents) {
      queries.push(
        db.prepare(`
          SELECT login_id, display_name, full_name, class, class_number
          FROM users
          WHERE LOWER(COALESCE(role, 'student')) = 'student'
            AND LOWER(COALESCE(class, '')) != 'staff'
          ORDER BY class ASC, CAST(class_number AS INTEGER) ASC, display_name ASC
        `)
      );
    }

    const batchRes = await db.batch(queries);
    const msgRows = batchRes[0]?.results || [];
    const totalUnreadAdminReplies = Number(batchRes[1]?.results?.[0]?.cnt ?? 0);
    const messages = msgRows.map((row) => formatMessageRow(row, true));

    const body = {
      ok: true,
      viewerRole: "admin",
      viewer: buildViewerPayload(user),
      unreadCount: totalUnreadAdminReplies,
      messages
    };

    if (includeStudents) {
      body.students = (batchRes[2]?.results || []).map((s) => ({
        login_id: String(s.login_id || ""),
        display_name: String(s.display_name || s.full_name || s.login_id || ""),
        full_name: String(s.full_name || ""),
        class: String(s.class || "").trim().toUpperCase(),
        class_number: s.class_number ?? "",
        label: formatStudentLabel(s.class, s.class_number, s.display_name || s.full_name, s.login_id)
      }));
    }

    return { status: 200, body };
  }

  // Student path: indexed 3-branch UNION ALL on idx_teacher_messages_target_ms (LIMIT 30)
  const studentClass = String(user.class || "").trim().toUpperCase();
  const studentLoginId = String(user.login_id || "").trim();

  const res = await db
    .prepare(`
      WITH matched AS (
        SELECT * FROM (
          SELECT * FROM teacher_messages
          WHERE target_type = 'all' AND target_value = ''
          ORDER BY created_ms DESC
          LIMIT 30
        )
        UNION ALL
        SELECT * FROM (
          SELECT * FROM teacher_messages
          WHERE target_type = 'class' AND target_value = ?
          ORDER BY created_ms DESC
          LIMIT 30
        )
        UNION ALL
        SELECT * FROM (
          SELECT * FROM teacher_messages
          WHERE target_type = 'student' AND target_value = ?
          ORDER BY created_ms DESC
          LIMIT 30
        )
        ORDER BY created_ms DESC
        LIMIT 30
      )
      SELECT
        m.id,
        m.sender_login_id,
        m.sender_name,
        m.target_type,
        m.target_value,
        m.subject,
        m.body_text,
        m.allow_replies,
        m.created_ms,
        CASE WHEN r.login_id IS NOT NULL THEN 1 ELSE 0 END AS is_read,
        (
          SELECT COUNT(*)
          FROM teacher_message_replies rep
          WHERE rep.message_id = m.id AND rep.student_login_id = ?
        ) AS reply_count,
        (
          SELECT COUNT(*)
          FROM teacher_message_replies rep
          WHERE rep.message_id = m.id
            AND rep.student_login_id = ?
            AND rep.sender_role != 'student'
            AND rep.is_read_by_student = 0
        ) AS unread_reply_count
      FROM matched m
      LEFT JOIN teacher_message_reads r
        ON r.message_id = m.id AND r.login_id = ?
      ORDER BY m.created_ms DESC, m.id DESC
    `)
    .bind(studentClass, studentLoginId, studentLoginId, studentLoginId, studentLoginId)
    .all();

  const messages = (res.results || []).map((row) => formatMessageRow(row, false));
  const unreadCount = messages.reduce((acc, m) => acc + (m.has_unread ? 1 : 0), 0);

  return {
    status: 200,
    body: {
      ok: true,
      viewerRole: "student",
      viewer: buildViewerPayload(user),
      unreadCount,
      messages
    }
  };
}

export async function getMessageThread(db, user, rawMessageId) {
  await ensureMessageTables(db);
  const messageId = Number(rawMessageId);
  if (!Number.isInteger(messageId) || messageId <= 0) {
    return { status: 400, body: { ok: false, error: "Invalid message_id." } };
  }

  const msgRow = await db
    .prepare("SELECT * FROM teacher_messages WHERE id = ?")
    .bind(messageId)
    .first();

  if (!msgRow) {
    return { status: 404, body: { ok: false, error: "Message not found." } };
  }

  const isAdmin = isMessageAdminUser(user);
  if (!isAdmin && !canUserAccessMessage(user, msgRow)) {
    return { status: 403, body: { ok: false, error: "You do not have permission to view this message." } };
  }

  if (isAdmin) {
    // Admin views ALL student & teacher replies across every student and marks unread student replies as read
    const [, repliesRes, readCountRes, targetStudentRes] = await db.batch([
      db
        .prepare("UPDATE teacher_message_replies SET is_read_by_admin = 1 WHERE message_id = ? AND is_read_by_admin = 0")
        .bind(messageId),
      db
        .prepare(`
          SELECT
            rep.*,
            u.display_name AS student_display_name,
            u.full_name AS student_full_name,
            u.class AS student_class,
            u.class_number AS student_class_number
          FROM teacher_message_replies rep
          LEFT JOIN users u ON LOWER(u.login_id) = LOWER(rep.student_login_id)
          WHERE rep.message_id = ?
          ORDER BY rep.created_ms ASC, rep.id ASC
        `)
        .bind(messageId),
      db.prepare("SELECT COUNT(*) AS cnt FROM teacher_message_reads WHERE message_id = ?").bind(messageId),
      db
        .prepare("SELECT login_id, display_name, full_name, class, class_number FROM users WHERE LOWER(login_id) = LOWER(?)")
        .bind(msgRow.target_type === "student" ? String(msgRow.target_value || "") : "")
    ]);

    const rawReplies = repliesRes?.results || [];
    const replies = rawReplies.map(formatReplyRow);
    const targetStudent = targetStudentRes?.results?.[0] || null;

    const threadMap = new Map();
    for (let i = 0; i < rawReplies.length; i += 1) {
      const r = rawReplies[i];
      const formatted = replies[i];
      const key = String(r.student_login_id || "").toLowerCase();
      if (!key) continue;
      let group = threadMap.get(key);
      if (!group) {
        const sClass = String(r.student_class || (r.sender_role === "student" ? r.sender_class : "") || "").trim().toUpperCase();
        const sNum = r.student_class_number ?? "";
        const sName = String(
          r.student_display_name ||
            r.student_full_name ||
            (r.sender_role === "student" ? r.sender_name : "") ||
            r.student_login_id
        ).trim();
        group = {
          student_login_id: String(r.student_login_id),
          student_name: sName,
          student_class: sClass,
          student_class_number: sNum,
          student_label: formatStudentLabel(sClass, sNum, sName, r.student_login_id),
          latest_ms: 0,
          replies: []
        };
        threadMap.set(key, group);
      }
      group.replies.push(formatted);
      if (formatted.created_ms > group.latest_ms) {
        group.latest_ms = formatted.created_ms;
      }
    }

    // If the message was addressed to a specific individual student and has no replies yet, seed an empty thread card so admin can send follow-ups directly
    if (msgRow.target_type === "student" && targetStudent) {
      const key = String(targetStudent.login_id).toLowerCase();
      if (!threadMap.has(key)) {
        const sClass = String(targetStudent.class || "").trim().toUpperCase();
        const sNum = targetStudent.class_number ?? "";
        const sName = String(targetStudent.display_name || targetStudent.full_name || targetStudent.login_id).trim();
        threadMap.set(key, {
          student_login_id: String(targetStudent.login_id),
          student_name: sName,
          student_class: sClass,
          student_class_number: sNum,
          student_label: formatStudentLabel(sClass, sNum, sName, targetStudent.login_id),
          latest_ms: 0,
          replies: []
        });
      }
    }

    const threads = Array.from(threadMap.values()).sort((a, b) => {
      if (b.latest_ms !== a.latest_ms) return b.latest_ms - a.latest_ms;
      const clsCmp = a.student_class.localeCompare(b.student_class);
      if (clsCmp !== 0) return clsCmp;
      return (Number(a.student_class_number) || 999) - (Number(b.student_class_number) || 999);
    });

    const enrichedRow = {
      ...msgRow,
      read_count: Number(readCountRes?.results?.[0]?.cnt ?? 0),
      reply_count: replies.length,
      student_reply_count: replies.filter((x) => x.sender_role === "student").length,
      unread_reply_count: 0,
      ...(targetStudent
        ? {
            target_student_name: targetStudent.display_name || targetStudent.full_name,
            target_student_class: targetStudent.class,
            target_student_number: targetStudent.class_number
          }
        : {})
    };

    return {
      status: 200,
      body: {
        ok: true,
        viewerRole: "admin",
        viewer: buildViewerPayload(user),
        message: formatMessageRow(enrichedRow, true),
        replies,
        threads
      }
    };
  }

  // Student thread load: strictly private to user.login_id
  const studentLoginId = String(user.login_id || "").trim();
  const [, repliesRes, readRowRes] = await db.batch([
    db
      .prepare(
        "UPDATE teacher_message_replies SET is_read_by_student = 1 WHERE message_id = ? AND student_login_id = ? AND is_read_by_student = 0"
      )
      .bind(messageId, studentLoginId),
    db
      .prepare(
        "SELECT * FROM teacher_message_replies WHERE message_id = ? AND student_login_id = ? ORDER BY created_ms ASC, id ASC"
      )
      .bind(messageId, studentLoginId),
    db
      .prepare("SELECT read_ms FROM teacher_message_reads WHERE message_id = ? AND login_id = ?")
      .bind(messageId, studentLoginId)
  ]);

  const replies = (repliesRes?.results || []).map(formatReplyRow);
  const isRead = readRowRes?.results?.length ? 1 : 0;

  return {
    status: 200,
    body: {
      ok: true,
      viewerRole: "student",
      viewer: buildViewerPayload(user),
      message: formatMessageRow(
        {
          ...msgRow,
          is_read: isRead,
          reply_count: replies.length,
          unread_reply_count: 0
        },
        false
      ),
      replies,
      threads: []
    }
  };
}

export async function createMessage(db, user, payload, nowMs = Date.now()) {
  await ensureMessageTables(db);
  if (!isMessageAdminUser(user)) {
    return { status: 403, body: { ok: false, error: "Only teachers can compose new messages." } };
  }

  const rawTargetType = String(payload?.target_type ?? payload?.targetType ?? "class").trim().toLowerCase();
  if (!["all", "class", "student"].includes(rawTargetType)) {
    return { status: 400, body: { ok: false, error: "Invalid target_type. Expected 'all', 'class', or 'student'." } };
  }

  const rawTargetValues = Array.isArray(payload?.target_values ?? payload?.targetValues)
    ? payload.target_values ?? payload.targetValues
    : null;
  const rawSingleTargetVal = String(payload?.target_value ?? payload?.targetValue ?? "").trim();

  // Resolve target list (supports multiple classes and multiple individual students across any classes)
  let resolvedTargets = [];

  if (rawTargetType === "all") {
    resolvedTargets = [{ targetValue: "", student: null }];
  } else if (rawTargetType === "class") {
    const rawList = rawTargetValues && rawTargetValues.length ? rawTargetValues : rawSingleTargetVal ? [rawSingleTargetVal] : [];
    const seen = new Set();
    for (const item of rawList) {
      const cls = String(item || "").trim().toUpperCase();
      if (!cls) continue;
      if (!MESSAGE_CLASSES.includes(cls)) {
        return { status: 400, body: { ok: false, error: `Invalid class "${cls}". Please select classes from 3A-4D.` } };
      }
      if (!seen.has(cls)) {
        seen.add(cls);
        resolvedTargets.push({ targetValue: cls, student: null });
      }
    }
    if (!resolvedTargets.length) {
      return { status: 400, body: { ok: false, error: "Please select at least one class (3A-4C)." } };
    }
  } else if (rawTargetType === "student") {
    const rawList = rawTargetValues && rawTargetValues.length ? rawTargetValues : rawSingleTargetVal ? [rawSingleTargetVal] : [];
    const uniqueLower = [];
    const seen = new Set();
    for (const item of rawList) {
      const id = String(item || "").trim();
      if (!id) continue;
      const lower = id.toLowerCase();
      if (!seen.has(lower)) {
        seen.add(lower);
        uniqueLower.push(lower);
      }
    }
    if (!uniqueLower.length) {
      return { status: 400, body: { ok: false, error: "Please select at least one student." } };
    }
    if (uniqueLower.length > 100) {
      return { status: 400, body: { ok: false, error: "You can select up to 100 individual students per transmission." } };
    }

    const placeholders = uniqueLower.map(() => "?").join(", ");
    const foundRes = await db
      .prepare(
        `SELECT login_id, display_name, full_name, class, class_number FROM users WHERE LOWER(login_id) IN (${placeholders})`
      )
      .bind(...uniqueLower)
      .all();

    const byLower = new Map();
    for (const row of foundRes?.results || []) {
      byLower.set(String(row.login_id).toLowerCase(), row);
    }
    for (const lower of uniqueLower) {
      const stu = byLower.get(lower);
      if (!stu) {
        return { status: 404, body: { ok: false, error: `Selected student account "${lower}" was not found.` } };
      }
      resolvedTargets.push({ targetValue: String(stu.login_id), student: stu });
    }
  }

  const subject = String(payload?.subject ?? "").trim();
  if (!subject) {
    return { status: 400, body: { ok: false, error: "Please enter a message subject." } };
  }
  if (subject.length > MAX_SUBJECT_LENGTH) {
    return { status: 400, body: { ok: false, error: `Subject must be ${MAX_SUBJECT_LENGTH} characters or fewer.` } };
  }

  const bodyText = String(payload?.body_text ?? payload?.bodyText ?? payload?.body ?? "").trim();
  if (!bodyText) {
    return { status: 400, body: { ok: false, error: "Please enter a message body." } };
  }
  if (bodyText.length > MAX_MESSAGE_LENGTH) {
    return { status: 400, body: { ok: false, error: `Message must be ${MAX_MESSAGE_LENGTH} characters or fewer.` } };
  }

  if (containsUnicodeEmoji(subject) || containsUnicodeEmoji(bodyText)) {
    return {
      status: 400,
      body: { ok: false, error: "Unicode emojis are not supported on the 80s Telex printer. Please use plain text." }
    };
  }

  const rawAllow = payload?.allow_replies ?? payload?.allowReplies;
  const allowReplies = rawAllow === 0 || rawAllow === "0" || rawAllow === false ? 0 : 1;
  const senderName = String(user.display_name || user.full_name || user.login_id || "Teacher").trim();

  const insertStmts = resolvedTargets.map((t) =>
    db
      .prepare(`
        INSERT INTO teacher_messages (
          sender_login_id, sender_name, target_type, target_value, subject, body_text, allow_replies, created_ms
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .bind(user.login_id, senderName, rawTargetType, t.targetValue, subject, bodyText, allowReplies, nowMs)
  );

  const batchResults = await db.batch(insertStmts);
  const createdMessages = resolvedTargets.map((t, idx) => {
    const newId = Number(batchResults[idx]?.meta?.last_row_id || 0);
    return formatMessageRow(
      {
        id: newId,
        sender_login_id: user.login_id,
        sender_name: senderName,
        target_type: rawTargetType,
        target_value: t.targetValue,
        subject,
        body_text: bodyText,
        allow_replies: allowReplies,
        created_ms: nowMs,
        read_count: 0,
        reply_count: 0,
        student_reply_count: 0,
        unread_reply_count: 0,
        ...(t.student
          ? {
              target_student_name: t.student.display_name || t.student.full_name,
              target_student_class: t.student.class,
              target_student_number: t.student.class_number
            }
          : {})
      },
      true
    );
  });

  return {
    status: 201,
    body: {
      ok: true,
      count: createdMessages.length,
      message: createdMessages[0],
      messages: createdMessages
    }
  };
}

export async function updateMessageSettings(db, user, rawMessageId, payload) {
  await ensureMessageTables(db);
  if (!isMessageAdminUser(user)) {
    return { status: 403, body: { ok: false, error: "Teacher admin access required." } };
  }

  const messageId = Number(rawMessageId);
  if (!Number.isInteger(messageId) || messageId <= 0) {
    return { status: 400, body: { ok: false, error: "Invalid message ID." } };
  }

  const existing = await db
    .prepare("SELECT * FROM teacher_messages WHERE id = ?")
    .bind(messageId)
    .first();

  if (!existing) {
    return { status: 404, body: { ok: false, error: "Message not found." } };
  }

  const rawAllow = payload?.allow_replies ?? payload?.allowReplies;
  let nextAllow;
  if (rawAllow === undefined || rawAllow === null) {
    nextAllow = Number(existing.allow_replies) === 1 ? 0 : 1;
  } else {
    nextAllow = rawAllow === 1 || rawAllow === "1" || rawAllow === true ? 1 : 0;
  }

  await db
    .prepare("UPDATE teacher_messages SET allow_replies = ? WHERE id = ?")
    .bind(nextAllow, messageId)
    .run();

  return {
    status: 200,
    body: {
      ok: true,
      message: formatMessageRow({ ...existing, allow_replies: nextAllow }, true)
    }
  };
}

export async function postMessageReply(db, user, payload, nowMs = Date.now()) {
  await ensureMessageTables(db);
  const messageId = Number(payload?.message_id ?? payload?.messageId);
  if (!Number.isInteger(messageId) || messageId <= 0) {
    return { status: 400, body: { ok: false, error: "Invalid message_id." } };
  }

  const msgRow = await db
    .prepare("SELECT * FROM teacher_messages WHERE id = ?")
    .bind(messageId)
    .first();

  if (!msgRow) {
    return { status: 404, body: { ok: false, error: "Message not found." } };
  }

  const isAdmin = isMessageAdminUser(user);
  const rawBody = typeof (payload?.body_text ?? payload?.bodyText ?? payload?.body) === "string"
    ? (payload.body_text ?? payload.bodyText ?? payload.body)
    : "";
  const bodyText = rawBody.trim();

  if (!isAdmin) {
    if (!canUserAccessMessage(user, msgRow)) {
      return { status: 403, body: { ok: false, error: "You cannot reply to this message." } };
    }
    if (Number(msgRow.allow_replies) !== 1) {
      return {
        status: 403,
        body: { ok: false, error: "Replies are disabled for this announcement." }
      };
    }
    if (!bodyText) {
      return { status: 400, body: { ok: false, error: "Please enter a reply before transmitting." } };
    }
    if (bodyText.length > MAX_REPLY_LENGTH) {
      return { status: 400, body: { ok: false, error: `Reply must be ${MAX_REPLY_LENGTH} characters or fewer.` } };
    }

    const contentCheck = checkPadletContent(bodyText, { checkEmoji: true });
    if (!contentCheck.ok) {
      const runId = `msg-penalty-${nowMs}-${Math.random().toString(36).slice(2, 8)}`;
      const [, , ptsRes] = await db.batch([
        db
          .prepare("UPDATE users SET points = MAX(0, COALESCE(points, 0) - ?) WHERE LOWER(login_id) = LOWER(?)")
          .bind(MESSAGE_PENALTY_FINE, user.login_id),
        db
          .prepare(
            "INSERT INTO score_logs (login_id, game, score, points_awarded, run_id) VALUES (?, 'message_penalty', 0, ?, ?)"
          )
          .bind(user.login_id, -MESSAGE_PENALTY_FINE, runId),
        db.prepare("SELECT points FROM users WHERE LOWER(login_id) = LOWER(?)").bind(user.login_id)
      ]);
      const updatedPoints = Math.max(0, Number(ptsRes?.results?.[0]?.points ?? 0));
      return {
        status: 400,
        body: {
          ok: false,
          penalized: true,
          fine: MESSAGE_PENALTY_FINE,
          points: updatedPoints,
          error: PENALTY_ERROR_MESSAGE
        }
      };
    }

    const studentLoginId = String(user.login_id);
    const senderName = String(user.display_name || user.full_name || user.login_id).trim();
    const senderClass = String(user.class || "").trim().toUpperCase();

    const [insertRes] = await db.batch([
      db
        .prepare(`
          INSERT INTO teacher_message_replies (
            message_id, student_login_id, sender_login_id, sender_name, sender_class,
            sender_role, body_text, is_read_by_admin, is_read_by_student, created_ms
          ) VALUES (?, ?, ?, ?, ?, 'student', ?, 0, 1, ?)
        `)
        .bind(messageId, studentLoginId, studentLoginId, senderName, senderClass, bodyText, nowMs),
      db
        .prepare("INSERT OR IGNORE INTO teacher_message_reads (message_id, login_id, read_ms) VALUES (?, ?, ?)")
        .bind(messageId, studentLoginId, nowMs)
    ]);

    const replyId = Number(insertRes?.meta?.last_row_id || 0);
    return {
      status: 201,
      body: {
        ok: true,
        reply: formatReplyRow({
          id: replyId,
          message_id: messageId,
          student_login_id: studentLoginId,
          sender_login_id: studentLoginId,
          sender_name: senderName,
          sender_class: senderClass,
          sender_role: "student",
          body_text: bodyText,
          is_read_by_admin: 0,
          is_read_by_student: 1,
          created_ms: nowMs
        })
      }
    };
  }

  // Admin reply path
  if (!bodyText) {
    return { status: 400, body: { ok: false, error: "Please enter a reply message." } };
  }
  if (bodyText.length > MAX_REPLY_LENGTH) {
    return { status: 400, body: { ok: false, error: `Reply must be ${MAX_REPLY_LENGTH} characters or fewer.` } };
  }

  const adminCheck = checkPadletContent(bodyText, { checkEmoji: true });
  if (!adminCheck.ok) {
    return {
      status: 400,
      body: {
        ok: false,
        penalized: false,
        error:
          adminCheck.reason === "emoji"
            ? "Unicode emojis are not supported on the 80s Telex printer. Please use plain text."
            : KIND_LANGUAGE_WARNING
      }
    };
  }

  const rawStudentId = String(
    payload?.student_login_id ??
      payload?.studentLoginId ??
      (msgRow.target_type === "student" ? msgRow.target_value : "")
  ).trim();

  if (!rawStudentId) {
    return { status: 400, body: { ok: false, error: "Please specify student_login_id for the reply thread." } };
  }

  const targetStudent = await db
    .prepare("SELECT login_id, display_name, full_name, class, class_number FROM users WHERE LOWER(login_id) = LOWER(?)")
    .bind(rawStudentId)
    .first();

  if (!targetStudent) {
    return { status: 404, body: { ok: false, error: "Target student account not found." } };
  }

  const studentLoginId = String(targetStudent.login_id);
  const senderName = String(user.display_name || user.full_name || "Teacher").trim();
  const senderClass = String(user.class || "Staff").trim();

  const [insertRes] = await db.batch([
    db
      .prepare(`
        INSERT INTO teacher_message_replies (
          message_id, student_login_id, sender_login_id, sender_name, sender_class,
          sender_role, body_text, is_read_by_admin, is_read_by_student, created_ms
        ) VALUES (?, ?, ?, ?, ?, 'admin', ?, 1, 0, ?)
      `)
      .bind(messageId, studentLoginId, user.login_id, senderName, senderClass, bodyText, nowMs),
    db
      .prepare(
        "UPDATE teacher_message_replies SET is_read_by_admin = 1 WHERE message_id = ? AND student_login_id = ? AND is_read_by_admin = 0"
      )
      .bind(messageId, studentLoginId)
  ]);

  const replyId = Number(insertRes?.meta?.last_row_id || 0);
  return {
    status: 201,
    body: {
      ok: true,
      reply: formatReplyRow({
        id: replyId,
        message_id: messageId,
        student_login_id: studentLoginId,
        sender_login_id: user.login_id,
        sender_name: senderName,
        sender_class: senderClass,
        sender_role: "admin",
        body_text: bodyText,
        is_read_by_admin: 1,
        is_read_by_student: 0,
        created_ms: nowMs
      })
    }
  };
}

export async function markMessageRead(db, user, payload, nowMs = Date.now()) {
  await ensureMessageTables(db);
  const messageId = Number(payload?.message_id ?? payload?.messageId);
  if (!Number.isInteger(messageId) || messageId <= 0) {
    return { status: 400, body: { ok: false, error: "Invalid message_id." } };
  }

  const msgRow = await db
    .prepare("SELECT * FROM teacher_messages WHERE id = ?")
    .bind(messageId)
    .first();

  if (!msgRow) {
    return { status: 404, body: { ok: false, error: "Message not found." } };
  }

  if (isMessageAdminUser(user)) {
    const rawStudentId = String(payload?.student_login_id ?? payload?.studentLoginId ?? "").trim();
    if (rawStudentId) {
      await db
        .prepare(
          "UPDATE teacher_message_replies SET is_read_by_admin = 1 WHERE message_id = ? AND LOWER(student_login_id) = LOWER(?) AND is_read_by_admin = 0"
        )
        .bind(messageId, rawStudentId)
        .run();
    } else {
      await db
        .prepare("UPDATE teacher_message_replies SET is_read_by_admin = 1 WHERE message_id = ? AND is_read_by_admin = 0")
        .bind(messageId)
        .run();
    }
    return { status: 200, body: { ok: true, message_id: messageId, is_read: 1 } };
  }

  if (!canUserAccessMessage(user, msgRow)) {
    return { status: 403, body: { ok: false, error: "You do not have permission to access this message." } };
  }

  const studentLoginId = String(user.login_id);
  await db.batch([
    db
      .prepare("INSERT OR IGNORE INTO teacher_message_reads (message_id, login_id, read_ms) VALUES (?, ?, ?)")
      .bind(messageId, studentLoginId, nowMs),
    db
      .prepare(
        "UPDATE teacher_message_replies SET is_read_by_student = 1 WHERE message_id = ? AND student_login_id = ? AND is_read_by_student = 0"
      )
      .bind(messageId, studentLoginId)
  ]);

  return { status: 200, body: { ok: true, message_id: messageId, is_read: 1 } };
}

export async function deleteMessage(db, user, rawMessageId) {
  await ensureMessageTables(db);
  if (!isMessageAdminUser(user)) {
    return { status: 403, body: { ok: false, error: "Teacher admin access required." } };
  }

  const messageId = Number(rawMessageId);
  if (!Number.isInteger(messageId) || messageId <= 0) {
    return { status: 400, body: { ok: false, error: "Invalid message ID." } };
  }

  const existing = await db
    .prepare("SELECT id FROM teacher_messages WHERE id = ?")
    .bind(messageId)
    .first();

  if (!existing) {
    return { status: 404, body: { ok: false, error: "Message not found." } };
  }

  await db.batch([
    db.prepare("DELETE FROM teacher_message_replies WHERE message_id = ?").bind(messageId),
    db.prepare("DELETE FROM teacher_message_reads WHERE message_id = ?").bind(messageId),
    db.prepare("DELETE FROM teacher_messages WHERE id = ?").bind(messageId)
  ]);

  return { status: 200, body: { ok: true, deletedId: messageId } };
}
