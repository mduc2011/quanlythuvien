// ============================================
// CẤU HÌNH
// ============================================

// Đổi URL này nếu backend chạy ở port/địa chỉ khác
const API_BASE = "https://quanlythuvienbe.onrender.com";

// State lưu trong bộ nhớ (KHÔNG dùng localStorage trong artifact preview,
// nhưng khi chạy ở máy thật bạn có thể đổi sang localStorage để giữ
// đăng nhập qua các lần load trang)
let state = {
  token: null,
  username: null,
  role: null,
};

// ============================================
// HELPER — gọi API có sẵn xử lý lỗi & token
// ============================================

async function apiCall(path, { method = "GET", body = null, auth = true } = {}) {
  const headers = { "Content-Type": "application/json" };

  // Nếu route cần xác thực, gắn Bearer token vào header
  if (auth && state.token) {
    headers["Authorization"] = `Bearer ${state.token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : null,
  });

  // FastAPI trả lỗi dạng { detail: "..." } — đọc ra để hiện cho người dùng
  if (!res.ok) {
    let detail = `Lỗi ${res.status}`;
    try {
      const data = await res.json();
      detail = data.detail || detail;
    } catch (_) {}
    throw new Error(detail);
  }

  // Một số response không có body (204), tránh lỗi parse JSON
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

// ============================================
// TOAST — thông báo nhỏ ở dưới màn hình
// ============================================

function showToast(message, type = "default") {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.className = `toast show ${type}`;
  setTimeout(() => {
    toast.className = "toast";
  }, 2800);
}

// ============================================
// AUTH — đăng nhập / đăng ký
// ============================================

let authMode = "login"; // "login" | "register"

const authForm        = document.getElementById("authForm");
const authTitle       = document.getElementById("authTitle");
const authSub         = document.getElementById("authSub");
const authSubmitBtn   = document.getElementById("authSubmitBtn");
const authSwitchText  = document.getElementById("authSwitchText");
const authSwitchBtn   = document.getElementById("authSwitchBtn");
const authError       = document.getElementById("authError");

authSwitchBtn.addEventListener("click", () => {
  authMode = authMode === "login" ? "register" : "login";
  updateAuthUI();
});

function updateAuthUI() {
  authError.classList.remove("show");
  if (authMode === "login") {
    authTitle.textContent = "Đăng nhập";
    authSub.textContent = "Vào thư viện để mượn và quản lý sách";
    authSubmitBtn.textContent = "Đăng nhập";
    authSwitchText.textContent = "Chưa có tài khoản?";
    authSwitchBtn.textContent = "Đăng ký ngay";
  } else {
    authTitle.textContent = "Đăng ký";
    authSub.textContent = "Tạo tài khoản mới để bắt đầu mượn sách";
    authSubmitBtn.textContent = "Đăng ký";
    authSwitchText.textContent = "Đã có tài khoản?";
    authSwitchBtn.textContent = "Đăng nhập";
  }
}

authForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const username = document.getElementById("username").value.trim();
  const password = document.getElementById("password").value;

  authError.classList.remove("show");
  authSubmitBtn.disabled = true;

  try {
    if (authMode === "register") {
      // Đăng ký xong KHÔNG tự đăng nhập — bắt người dùng tự login lại
      // (khớp với logic backend: register không trả token)
      await apiCall("/auth/register", {
        method: "POST",
        auth: false,
        body: { username, password },
      });
      showToast("Đăng ký thành công, hãy đăng nhập", "success");
      authMode = "login";
      updateAuthUI();
      authForm.reset();
    } else {
      // Login trả về { access_token, token_type, role }
      const data = await apiCall("/auth/login", {
        method: "POST",
        auth: false,
        body: { username, password },
      });
      state.token = data.access_token;
      state.username = username;
      state.role = data.role;
      enterApp();
    }
  } catch (err) {
    authError.textContent = err.message;
    authError.classList.add("show");
  } finally {
    authSubmitBtn.disabled = false;
  }
});

document.getElementById("logoutBtn").addEventListener("click", () => {
  state = { token: null, username: null, role: null };
  document.getElementById("mainApp").style.display = "none";
  document.getElementById("authScreen").style.display = "flex";
  authForm.reset();
});

// ============================================
// CHUYỂN VÀO APP CHÍNH SAU KHI LOGIN
// ============================================

function enterApp() {
  document.getElementById("authScreen").style.display = "none";
  document.getElementById("mainApp").style.display = "block";

  document.getElementById("usernameDisplay").textContent = state.username;
  const roleChip = document.getElementById("roleChip");
  roleChip.textContent = state.role;
  roleChip.classList.toggle("admin", state.role === "admin");

  // Chỉ admin mới thấy form thêm sách và tab "Tất cả lượt mượn"
  const isAdmin = state.role === "admin";
  document.getElementById("addBookPanel").style.display = isAdmin ? "block" : "none";
  document.getElementById("allBorrowsTab").style.display = isAdmin ? "inline-block" : "none";

  loadBooks();
}

// ============================================
// TABS
// ============================================

document.querySelectorAll(".tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach((t) => t.classList.remove("active"));
    document.querySelectorAll(".panel").forEach((p) => p.classList.remove("active"));
    tab.classList.add("active");
    document.getElementById(`panel-${tab.dataset.tab}`).classList.add("active");

    if (tab.dataset.tab === "my-borrows") loadMyBorrows();
    if (tab.dataset.tab === "all-borrows") loadAllBorrows();
  });
});

// ============================================
// KHO SÁCH — GET /books/
// ============================================

async function loadBooks() {
  try {
    const books = await apiCall("/books/");
    renderBooks(books);
  } catch (err) {
    showToast(err.message, "error");
  }
}

function renderBooks(books) {
  const grid = document.getElementById("bookGrid");
  const empty = document.getElementById("bookEmpty");
  document.getElementById("bookCount").textContent = `${books.length} cuốn`;

  if (books.length === 0) {
    grid.innerHTML = "";
    empty.style.display = "block";
    return;
  }
  empty.style.display = "none";

  const isAdmin = state.role === "admin";

  grid.innerHTML = books.map((book) => `
    <div class="book-card ${book.quantity < 1 ? "out-of-stock" : ""}">
      <div class="book-spine"></div>
      <span class="book-id-tag">SÁCH #${String(book.id).padStart(3, "0")}</span>
      <h3 class="book-title">${escapeHtml(book.title)}</h3>
      <p class="book-author">— ${escapeHtml(book.author || "Không rõ tác giả")}</p>
      <div class="book-meta">
        <span class="book-qty ${book.quantity < 1 ? "zero" : ""}">
          ${book.quantity > 0 ? `Còn ${book.quantity} cuốn` : "Đã hết"}
        </span>
        <div class="book-actions">
          <button class="btn btn-primary btn-sm" ${book.quantity < 1 ? "disabled" : ""}
            onclick="borrowBook(${book.id}, '${escapeHtml(book.title).replace(/'/g, "\\'")}', '${escapeHtml(book.author || "").replace(/'/g, "\\'")}')">
            Mượn
          </button>
          ${isAdmin ? `
            <button class="icon-btn" title="Xóa sách" onclick="deleteBook(${book.id})">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m3 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6h14z"/></svg>
            </button>
          ` : ""}
        </div>
      </div>
    </div>
  `).join("");
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

// ============================================
// ADMIN — THÊM SÁCH — POST /books/
// ============================================

document.getElementById("addBookForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const title = document.getElementById("newBookTitle").value.trim();
  const author = document.getElementById("newBookAuthor").value.trim();
  const quantity = parseInt(document.getElementById("newBookQty").value, 10);

  try {
    await apiCall("/books/", {
      method: "POST",
      body: { title, author, quantity },
    });
    showToast("Đã thêm sách mới", "success");
    e.target.reset();
    document.getElementById("newBookQty").value = 1;
    loadBooks();
  } catch (err) {
    showToast(err.message, "error");
  }
});

// ============================================
// ADMIN — XÓA SÁCH — DELETE /books/{id}
// ============================================

async function deleteBook(bookId) {
  if (!confirm("Xóa cuốn sách này khỏi kho?")) return;
  try {
    await apiCall(`/books/${bookId}`, { method: "DELETE" });
    showToast("Đã xóa sách", "success");
    loadBooks();
  } catch (err) {
    showToast(err.message, "error");
  }
}

// ============================================
// MƯỢN SÁCH — POST /books/{id}/borrow
// ============================================

async function borrowBook(bookId, title, author) {
  try {
    await apiCall(`/books/${bookId}/borrow`, { method: "POST" });
    showToast("Mượn sách thành công", "success");
    showLibraryCard(title, author);
    loadBooks();
  } catch (err) {
    showToast(err.message, "error");
  }
}

function showLibraryCard(title, author) {
  document.getElementById("cardBookTitle").textContent = title;
  document.getElementById("cardBookAuthor").textContent = author ? `— ${author}` : "";
  document.getElementById("cardUsername").textContent = state.username;
  document.getElementById("cardDate").textContent = new Date().toLocaleDateString("vi-VN");
  document.getElementById("cardOverlay").classList.add("show");
}

document.getElementById("closeCardBtn").addEventListener("click", () => {
  document.getElementById("cardOverlay").classList.remove("show");
});

// ============================================
// LỊCH SỬ MƯỢN CỦA TÔI — GET /books/my-borrows
// ============================================

async function loadMyBorrows() {
  try {
    const borrows = await apiCall("/books/my-borrows");
    const body = document.getElementById("myBorrowsBody");
    const empty = document.getElementById("myBorrowsEmpty");
    const table = document.getElementById("myBorrowsTable");

    if (borrows.length === 0) {
      table.style.display = "none";
      empty.style.display = "block";
      return;
    }
    table.style.display = "table";
    empty.style.display = "none";

    body.innerHTML = borrows.map((b) => `
      <tr>
        <td>#${b.id}</td>
        <td>Sách #${b.book_id}</td>
        <td>${b.borrowed_at ? b.borrowed_at.split(".")[0] : "—"}</td>
        <td>
          <span class="status-pill ${b.returned ? "returned" : "borrowed"}">
            ${b.returned ? "Đã trả" : "Đang mượn"}
          </span>
        </td>
      </tr>
    `).join("");
  } catch (err) {
    showToast(err.message, "error");
  }
}

// ============================================
// TẤT CẢ LƯỢT MƯỢN (ADMIN) — GET /books/all-borrows
// ============================================

async function loadAllBorrows() {
  try {
    const borrows = await apiCall("/books/all-borrows");
    const body = document.getElementById("allBorrowsBody");
    const empty = document.getElementById("allBorrowsEmpty");
    const table = document.getElementById("allBorrowsTable");

    if (borrows.length === 0) {
      table.style.display = "none";
      empty.style.display = "block";
      return;
    }
    table.style.display = "table";
    empty.style.display = "none";

    body.innerHTML = borrows.map((b) => `
      <tr>
        <td>#${b.id}</td>
        <td>Người dùng #${b.user_id}</td>
        <td>Sách #${b.book_id}</td>
        <td>${b.borrowed_at ? b.borrowed_at.split(".")[0] : "—"}</td>
        <td>
          <span class="status-pill ${b.returned ? "returned" : "borrowed"}">
            ${b.returned ? "Đã trả" : "Đang mượn"}
          </span>
        </td>
      </tr>
    `).join("");
  } catch (err) {
    showToast(err.message, "error");
  }
}
