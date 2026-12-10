import { auth } from "./firebase-config.js";
import {
  onAuthStateChanged,
  setPersistence,
  browserLocalPersistence,
  signInWithEmailAndPassword
} from "https://www.gstatic.com/firebasejs/12.19.0/firebase-auth.js";

const loginForm = document.getElementById("loginForm");
const loginIdInput = document.getElementById("loginId");
const loginPasswordInput = document.getElementById("loginPassword");
const loginMessage = document.getElementById("loginMessage");
const togglePassword = document.getElementById("togglePassword");
const loginButton = loginForm?.querySelector('button[type="submit"]');

const rememberEmail = document.getElementById("rememberEmail");
const rememberKey = "hanmaum:rememberEmail:v1";
try {
  const saved = localStorage.getItem(rememberKey);
  if (saved) { loginIdInput.value = saved; rememberEmail.checked = true; }
} catch (_) {}
rememberEmail.addEventListener("change", () => {
  if (!rememberEmail.checked) { try { localStorage.removeItem(rememberKey); } catch (_) {} }
});
let submitting = false;

if (togglePassword) {
  togglePassword.addEventListener("click", () => {
    const show = loginPasswordInput.type === "password";
    loginPasswordInput.type = show ? "text" : "password";
    togglePassword.textContent = show ? "숨김" : "보기";
  });
}

function showMessage(message, type = "error") {
  if (!loginMessage) return;
  loginMessage.textContent = message;
  loginMessage.className = `login-message ${type}`;
}

function saveLoginUser(user) {
  const name = user.displayName || user.email || "직원";
  sessionStorage.setItem("isLoggedIn", "true");
  sessionStorage.setItem("loginUser", name);
  localStorage.setItem("isLoggedIn", "true");
  localStorage.setItem("loginUser", name);
}

onAuthStateChanged(auth, (user) => {
  if (user && !submitting) {
    saveLoginUser(user);
    window.location.replace("html/today-tasks.html");
  }
});

loginForm?.addEventListener("submit", async (event) => {
  event.preventDefault();

  const email = loginIdInput.value.trim();
  const password = loginPasswordInput.value;

  if (!email || !password) {
    showMessage("이메일과 비밀번호를 모두 입력해주세요.");
    return;
  }

  submitting = true;
  loginButton.disabled = true;
  loginButton.textContent = "로그인 중...";
  showMessage("");

  try {
    await setPersistence(auth, browserLocalPersistence);
    const credential = await signInWithEmailAndPassword(auth, email, password);
    try {
      if (rememberEmail.checked) localStorage.setItem(rememberKey, email);
      else localStorage.removeItem(rememberKey);
    } catch (_) {}
    localStorage.setItem("hanmaum:lastUserActivity:v1", String(Date.now()));
    saveLoginUser(credential.user);
    window.location.replace("html/today-tasks.html");
  } catch (error) {
    console.error("Firebase login error:", error);
    showMessage("이메일 또는 비밀번호가 맞지 않습니다.");
  } finally {
    submitting = false;
    loginButton.disabled = false;
    loginButton.textContent = "로그인";
  }
});

const idleNotice=sessionStorage.getItem("hanmaum:idleLogoutNotice");
if(idleNotice){showMessage(idleNotice,"error");sessionStorage.removeItem("hanmaum:idleLogoutNotice");}
