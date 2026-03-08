const light = document.getElementById("mouseLight");
let targetX = window.innerWidth / 2,
  targetY = window.innerHeight / 2;
let currentX = targetX,
  currentY = targetY;

// 1. 光晕平滑追踪 (缓动动画)
function animate() {
  currentX += (targetX - currentX) * 0.05;
  currentY += (targetY - currentY) * 0.05;
  light.style.left = currentX + "px";
  light.style.top = currentY + "px";
  requestAnimationFrame(animate);
}
animate();

document.addEventListener("mousemove", (e) => {
  targetX = e.clientX;
  targetY = e.clientY;
});

// 2. 界面状态切换
const startBtn = document.getElementById("startBtn");
const loginForm = document.getElementById("loginForm");

startBtn.addEventListener("click", () => {
  // 隐藏开始按钮，显示表单并触发淡入动画
  startBtn.style.display = "none";
  loginForm.classList.add("fade-in");
});

// 3. 登录处理与状态保存
loginForm.addEventListener("submit", (e) => {
  e.preventDefault();

  const user = document.getElementById("username").value;

  // 模拟创建 login 数据并保存到本地
  const sessionData = {
    username: user,
    loginDate: new Date().toLocaleString(),
    isLoggedIn: true,
  };

  // 将状态存入浏览器，刷新也不会丢失
  localStorage.setItem("threebody_session", JSON.stringify(sessionData));

  // 执行退出动画并跳转
  document.body.classList.add("fade-out");

  setTimeout(() => {
    // 跳转到你同目录下的 main.html
    window.location.href = "main.html";
  }, 800);
});
