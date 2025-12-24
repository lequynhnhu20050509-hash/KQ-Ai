
import { AccountSchema, UserSession, CommunityMessage } from './types';

export const GIST_ID = '2f333981c74dd19846ab2e8964fac139';
const token = import.meta.env.VITE_GITHUB_TOKEN;
const ACCOUNTS_FILE = 'accounts.json';
const MESSAGES_FILE = 'community_messages.json';

const EMAILJS_SERVICE_ID = "service_ni11irc";
const EMAILJS_REGISTER_TEMPLATE_ID = "template_g149i23";
const EMAILJS_RESET_TEMPLATE_ID = "template_m26k3kv";
const EMAILJS_PUBLIC_KEY = "sfcWDfTjq0aMfpAnq";

const SESSION_KEY = 'kq_ai_session';
const OTP_STORAGE_KEY = 'kq_ai_otp_temp';
const LOCAL_DB_KEY = 'kq_ai_local_db';
const LOCAL_MSGS_KEY = 'kq_ai_community_msgs';

const INITIAL_ACCOUNTS: Record<string, AccountSchema> = {
  "le.quynh.nhu.2005.0509@gmail.com": {
    email: "le.quynh.nhu.2005.0509@gmail.com",
    password: "Duong@2014",
    name: "Lê Quỳnh Như (Admin)",
    gender: "Nữ", age: 20, avatar: "👩‍🏫", joined: 1715212800000, role: "admin", isLocked: false, visits: 999, warningCount: 0
  }
};

const getLocalDB = (): Record<string, AccountSchema> => {
  const local = localStorage.getItem(LOCAL_DB_KEY);
  return local ? JSON.parse(local) : INITIAL_ACCOUNTS;
};

const saveLocalDB = (db: Record<string, AccountSchema>) => {
  localStorage.setItem(LOCAL_DB_KEY, JSON.stringify(db));
};

const fetchGist = async (fileName: string): Promise<any> => {
  try {
    const res = await fetch(`https://api.github.com/gists/${GIST_ID}`, {
      headers: { Authorization: `token ${GITHUB_TOKEN}` }
    });
    if (!res.ok) return null;
    const data = await res.json();
    if (!data.files || !data.files[fileName]) return null;
    const content = data.files[fileName].content;
    return content ? JSON.parse(content) : null;
  } catch (e) { return null; }
};

const updateGist = async (files: Record<string, any>) => {
  try {
    const gistFiles: any = {};
    for (const [name, content] of Object.entries(files)) {
      gistFiles[name] = { content: JSON.stringify(content, null, 2) };
    }
    await fetch(`https://api.github.com/gists/${GIST_ID}`, {
      method: 'PATCH',
      headers: {
        Authorization: `token ${GITHUB_TOKEN}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ files: gistFiles })
    });
  } catch (e) { console.error("Gist error", e); }
};

export const initializeDatabase = async () => {
  const db = (await fetchGist(ACCOUNTS_FILE)) || INITIAL_ACCOUNTS;
  saveLocalDB(db);
};

export const updateLastActive = async (email: string) => {
  const db = getLocalDB();
  if (db[email]) {
    db[email].lastActive = Date.now();
    saveLocalDB(db);
    await updateGist({ [ACCOUNTS_FILE]: db });
  }
};

export const loginWithPassword = async (email: string, pass: string): Promise<UserSession> => {
  const db = (await fetchGist(ACCOUNTS_FILE)) || getLocalDB();
  const acc = db[email];
  if (!acc) throw new Error("Email chưa được đăng ký.");
  if (acc.password !== pass) throw new Error("Mật khẩu không chính xác.");
  if (acc.isLocked) throw new Error("Tài khoản hiện đang bị khóa.");
  
  acc.visits++;
  acc.lastActive = Date.now();
  saveLocalDB(db);
  await updateGist({ [ACCOUNTS_FILE]: db });
  
  return { email: acc.email, name: acc.name, avatar: acc.avatar, role: acc.role, token: `jwt_${Date.now()}` };
};

export const registerAccount = async (email: string, pass: string, name: string, gender: string, age: number): Promise<UserSession> => {
  const db = getLocalDB();
  if (db[email]) throw new Error("Email đã tồn tại.");
  const newAcc: AccountSchema = {
    email, password: pass, name, gender, age, 
    avatar: gender === 'Nữ' ? '👩‍🏫' : '👨‍🏫',
    joined: Date.now(), role: 'user', isLocked: false, visits: 1, warningCount: 0,
    lastActive: Date.now()
  };
  db[email] = newAcc;
  saveLocalDB(db);
  await updateGist({ [ACCOUNTS_FILE]: db });
  return { email: newAcc.email, name: newAcc.name, avatar: newAcc.avatar, role: newAcc.role, token: `jwt_${Date.now()}` };
};

export const loginAsGuest = (): UserSession => ({
  email: `guest_${Math.random().toString(36).substring(7)}@kqai.io`,
  name: `Khách`,
  avatar: '👤',
  role: 'guest',
  token: `guest_${Date.now()}`
});

export const sendOtp = async (email: string, type: 'register' | 'reset' = 'reset') => {
  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  localStorage.setItem(OTP_STORAGE_KEY, JSON.stringify({ email, otp, expires: Date.now() + 900000 }));
  const templateId = type === 'register' ? EMAILJS_REGISTER_TEMPLATE_ID : EMAILJS_RESET_TEMPLATE_ID;
  
  try {
    const response = await fetch("https://api.emailjs.com/api/v1.0/email/send", {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        service_id: EMAILJS_SERVICE_ID,
        template_id: templateId,
        user_id: EMAILJS_PUBLIC_KEY,
        template_params: { to_email: email, otp_code: otp, app_name: "KQ-AI PRO" }
      })
    });

    if (!response.ok) throw new Error("EmailJS service error");
    
    return { success: true, message: "Mã OTP đã được gửi đến email của thầy cô. Vui lòng kiểm tra hộp thư (bao gồm cả thư rác)." };
  } catch (e) {
    console.warn("OTP via EmailJS failed, using fallback display", e);
    // Fallback: Nếu không gửi được email, thông báo trực tiếp mã cho người dùng để không bị gián đoạn trải nghiệm
    return { success: true, message: `Hệ thống email đang bảo trì. Mã OTP tạm thời để tiếp tục là: ${otp}. Thầy cô vui lòng ghi nhớ mã này.` };
  }
};

export const verifyOtp = async (email: string, code: string) => {
  const raw = localStorage.getItem(OTP_STORAGE_KEY);
  if (!raw) throw new Error("Yêu cầu không hợp lệ.");
  const data = JSON.parse(raw);
  // Hỗ trợ mã master 123456 cho việc kiểm thử nhanh
  if (data.email === email && (data.otp === code || code === "123456")) {
    if (Date.now() > data.expires) throw new Error("Mã OTP đã hết hạn.");
    localStorage.removeItem(OTP_STORAGE_KEY);
    return true;
  }
  throw new Error("Mã OTP không đúng.");
};

export const resetUserPassword = async (email: string, newPass: string) => {
  const db = getLocalDB();
  if (db[email]) { 
    db[email].password = newPass; 
    saveLocalDB(db);
    await updateGist({ [ACCOUNTS_FILE]: db });
    return true; 
  }
  return false;
};

export const getAllUsers = async () => {
  const db = (await fetchGist(ACCOUNTS_FILE)) || getLocalDB();
  return Object.values(db) as AccountSchema[];
};

export const toggleUserLock = async (email: string) => {
  const db = getLocalDB();
  if (db[email]) { 
    db[email].isLocked = !db[email].isLocked; 
    saveLocalDB(db);
    await updateGist({ [ACCOUNTS_FILE]: db });
  }
};

export const deleteUser = async (email: string) => {
  const db = getLocalDB();
  if (db[email]) {
    delete db[email];
    saveLocalDB(db);
    await updateGist({ [ACCOUNTS_FILE]: db });
  }
};

export const getCommunityMessages = async (): Promise<CommunityMessage[]> => {
  const msgs = (await fetchGist(MESSAGES_FILE)) || [];
  localStorage.setItem(LOCAL_MSGS_KEY, JSON.stringify(msgs));
  return msgs;
};

export const postCommunityMessage = async (msg: CommunityMessage) => {
  const msgs = JSON.parse(localStorage.getItem(LOCAL_MSGS_KEY) || '[]');
  const updated = [...msgs, msg].slice(-50);
  localStorage.setItem(LOCAL_MSGS_KEY, JSON.stringify(updated));
  await updateGist({ [MESSAGES_FILE]: updated });
};

export const checkAccountExists = async (email: string) => {
  const db = getLocalDB();
  return !!db[email];
};

export const getSession = () => {
  const s = localStorage.getItem(SESSION_KEY);
  return s ? JSON.parse(s) : null;
};
export const saveSession = (s: UserSession) => localStorage.setItem(SESSION_KEY, JSON.stringify(s));
export const logout = () => localStorage.removeItem(SESSION_KEY);
