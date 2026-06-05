// ==================== MODELO DE DATOS ====================
let currentUser = null;
let guestMode = false;
let globalCommunityPosts = [];
let onboardingData = {};

const defaultHabits = [
    { id: "water", name: "Beber Agua", icon: "💧", iconClass: "water", meta: "8 vasos", unit: "vasos", value: 5, goalNum: 8, category: "Salud" },
{ id: "meditation", name: "Meditación", icon: "🧘", iconClass: "meditation", meta: "15 min", unit: "min", value: 1, goalNum: 15, category: "Bienestar" }
];

const DEFAULT_AVATAR = "https://i.pravatar.cc/200";

// ==================== PERSISTENCIA ====================
function saveUserData() {
    if (currentUser && !guestMode) {
        localStorage.setItem(`japi_user_${currentUser.email}`, JSON.stringify(currentUser));
        localStorage.setItem("japi_current_session", JSON.stringify({ email: currentUser.email, guest: false }));
    } else if (guestMode && currentUser) {
        localStorage.setItem("japi_guest_data", JSON.stringify({
            habits: currentUser.habits || [],
            streak: currentUser.streak || 15,
            name: currentUser.name,
            avatar: currentUser.avatar || DEFAULT_AVATAR,
            notificationSettings: currentUser.notificationSettings || {},
            onboardingCompleted: currentUser.onboardingCompleted || false
        }));
        localStorage.setItem("japi_current_session", JSON.stringify({ guest: true }));
    }
    localStorage.setItem("japi_community_posts", JSON.stringify(globalCommunityPosts));
}

function loadUserData(email) {
    const raw = localStorage.getItem(`japi_user_${email}`);
    if (raw) {
        currentUser = JSON.parse(raw);
        if (!currentUser.habits || currentUser.habits.length === 0) {
            currentUser.habits = JSON.parse(JSON.stringify(defaultHabits));
        }
        if (!currentUser.streak) currentUser.streak = 15;
        if (!currentUser.name) currentUser.name = email.split('@')[0];
        if (!currentUser.avatar) currentUser.avatar = DEFAULT_AVATAR;
        if (!currentUser.notificationSettings) {
            currentUser.notificationSettings = {
                habits: true,
                streak: true,
                community: false,
                promos: false
            };
        }
        if (currentUser.onboardingCompleted === undefined) {
            currentUser.onboardingCompleted = false;
        }
    } else {
        currentUser = {
            email: email,
            name: email.split('@')[0] || "Usuario",
            password: "123456",
            streak: 15,
            habits: JSON.parse(JSON.stringify(defaultHabits)),
            avatar: DEFAULT_AVATAR,
            notificationSettings: {
                habits: true,
                streak: true,
                community: false,
                promos: false
            },
            onboardingCompleted: false
        };
    }
    guestMode = false;
    saveUserData();
}

function loadGuest() {
    const guestData = localStorage.getItem("japi_guest_data");
    if (guestData) {
        const data = JSON.parse(guestData);
        currentUser = {
            name: data.name || "Invitado",
            email: "guest@japi.app",
            habits: data.habits || JSON.parse(JSON.stringify(defaultHabits)),
            streak: data.streak || 15,
            avatar: data.avatar || DEFAULT_AVATAR,
            notificationSettings: data.notificationSettings || {
                habits: true,
                streak: true,
                community: false,
                promos: false
            },
            onboardingCompleted: data.onboardingCompleted || false
        };
    } else {
        currentUser = {
            name: "Invitado",
            email: "guest@japi.app",
            habits: JSON.parse(JSON.stringify(defaultHabits)),
            streak: 15,
            avatar: DEFAULT_AVATAR,
            notificationSettings: {
                habits: true,
                streak: true,
                community: false,
                promos: false
            },
            onboardingCompleted: false
        };
    }
    guestMode = true;
    saveUserData();
}

function loadCommunityPosts() {
    const stored = localStorage.getItem("japi_community_posts");
    if (stored) {
        globalCommunityPosts = JSON.parse(stored);
    } else {
        globalCommunityPosts = [
            { id: Date.now() + 1, author: "Laura", avatar: "https://i.pravatar.cc/101", text: "Hoy completé 10 mil pasos 🚶", time: "Hace 2 horas" },
            { id: Date.now() + 2, author: "Carlos", avatar: "https://i.pravatar.cc/102", text: "7 días seguidos meditando 🧘", time: "Hace 5 horas" }
        ];
    }
}

// ==================== SPLASH Y WELCOME ====================
function hideSplash() {
    const splash = document.getElementById("splashScreen");
    if (splash) {
        setTimeout(() => {
            splash.style.opacity = "0";
            setTimeout(() => {
                splash.style.display = "none";
            }, 500);
        }, 1000);
    }
}

function showWelcomeOverlay() {
    const overlay = document.createElement("div");
    overlay.className = "welcome-overlay";
    overlay.innerHTML = `
    <div class="welcome-card">
    <i class="fa-solid fa-hand-peace"></i>
    <h2>¡Bienvenido!</h2>
    <p>${currentUser?.name || "JaPi"}, estamos felices de verte.</p>
    </div>
    `;
    document.body.appendChild(overlay);
    setTimeout(() => {
        if (overlay) overlay.remove();
    }, 2000);
}

function showBottomNav() {
    const bottomNav = document.getElementById("bottomNav");
    if (bottomNav) bottomNav.classList.add("visible");
}

function hideBottomNav() {
    const bottomNav = document.getElementById("bottomNav");
    if (bottomNav) bottomNav.classList.remove("visible");
}

// ==================== ONBOARDING ====================
function showOnboarding() {
    onboardingData = {};
    const overlay = document.createElement("div");
    overlay.className = "onboarding-overlay";
    overlay.id = "onboardingOverlay";
    document.querySelector(".phone").appendChild(overlay);
    showOnboardingStep1(overlay);
}

function showOnboardingStep1(container) {
    container.innerHTML = `
    <div class="onboarding-card">
    <h2>JaPi</h2>
    <h3>Conozcamos un poco sobre ti</h3>
    <p>¿Cómo te has sentido últimamente?</p>
    <div class="mood-buttons">
    <button class="mood-btn" data-mood="mal">😔 Mal</button>
    <button class="mood-btn" data-mood="regular">😐 Regular</button>
    <button class="mood-btn" data-mood="bien">🙂 Bien</button>
    <button class="mood-btn" data-mood="muybien">😄 Muy bien</button>
    </div>
    <button class="skip-btn" onclick="skipOnboarding()">Omitir por ahora</button>
    </div>
    `;

    container.querySelectorAll(".mood-btn").forEach(btn => {
        btn.onclick = () => {
            onboardingData.mood = btn.getAttribute("data-mood");
            showOnboardingStep2(container);
        };
    });
}

function showOnboardingStep2(container) {
    container.innerHTML = `
    <div class="onboarding-card">
    <h2>JaPi</h2>
    <h3>¿Qué te gustaría mejorar en este momento?</h3>
    <div class="improve-buttons">
    <button class="improve-btn" data-improve="celular">📱 Uso del celular</button>
    <button class="improve-btn" data-improve="tabaco">🚭 Consumo de tabaco</button>
    <button class="improve-btn" data-improve="comida">🍎 Comida</button>
    <button class="improve-btn" data-improve="productividad">💼 Productividad</button>
    <button class="improve-btn" data-improve="otro">✨ Otro</button>
    </div>
    <div class="other-input" id="otherImproveInput">
    <input type="text" placeholder="Especifica..." id="otherImproveText">
    </div>
    <button class="skip-btn" onclick="skipOnboarding()">Omitir por ahora</button>
    </div>
    `;

    const otherDiv = container.querySelector("#otherImproveInput");
    otherDiv.style.display = "none";

    container.querySelectorAll(".improve-btn").forEach(btn => {
        btn.onclick = () => {
            let value = btn.getAttribute("data-improve");
            if (value === "otro") {
                otherDiv.style.display = "block";
                document.getElementById("otherImproveText").onchange = () => {
                    onboardingData.improve = document.getElementById("otherImproveText").value;
                    showOnboardingStep3(container);
                };
            } else {
                onboardingData.improve = value;
                showOnboardingStep3(container);
            }
        };
    });
}

function showOnboardingStep3(container) {
    container.innerHTML = `
    <div class="onboarding-card">
    <h2>JaPi</h2>
    <h3>¿Cuándo sientes más necesidad de ese hábito?</h3>
    <div class="trigger-buttons">
    <button class="trigger-btn" data-trigger="estres">😫 Cuando estoy estresado</button>
    <button class="trigger-btn" data-trigger="aburrido">😐 Cuando estoy aburrido</button>
    <button class="trigger-btn" data-trigger="dormir">😴 Antes de dormir</button>
    <button class="trigger-btn" data-trigger="redes">📱 Al usar redes sociales</button>
    <button class="trigger-btn" data-trigger="otro">✨ Otro</button>
    </div>
    <div class="other-input" id="otherTriggerInput">
    <input type="text" placeholder="Especifica..." id="otherTriggerText">
    </div>
    <button class="skip-btn" onclick="skipOnboarding()">Omitir por ahora</button>
    </div>
    `;

    const otherDiv = container.querySelector("#otherTriggerInput");
    otherDiv.style.display = "none";

    container.querySelectorAll(".trigger-btn").forEach(btn => {
        btn.onclick = () => {
            let value = btn.getAttribute("data-trigger");
            if (value === "otro") {
                otherDiv.style.display = "block";
                document.getElementById("otherTriggerText").onchange = () => {
                    onboardingData.trigger = document.getElementById("otherTriggerText").value;
                    showOnboardingStep4(container);
                };
            } else {
                onboardingData.trigger = value;
                showOnboardingStep4(container);
            }
        };
    });
}

function showOnboardingStep4(container) {
    container.innerHTML = `
    <div class="onboarding-card">
    <h2>JaPi</h2>
    <h3>¿Qué te gustaría lograr con JaPi tratándose de tus hábitos?</h3>
    <div class="goal-buttons">
    <button class="goal-btn" data-goal="reducir">🎯 Reducirlo poco a poco</button>
    <button class="goal-btn" data-goal="control">📊 Tener más control</button>
    <button class="goal-btn" data-goal="dejar">🚀 Dejarlo completamente</button>
    <button class="goal-btn" data-goal="entender">🧠 Entender por qué lo hago</button>
    <button class="goal-btn" data-goal="otro">✨ Otro</button>
    </div>
    <div class="other-input" id="otherGoalInput">
    <input type="text" placeholder="Especifica..." id="otherGoalText">
    </div>
    <button class="onboarding-next" onclick="completeOnboarding()">Comenzar</button>
    </div>
    `;

    const otherDiv = container.querySelector("#otherGoalInput");
    otherDiv.style.display = "none";

    container.querySelectorAll(".goal-btn").forEach(btn => {
        btn.onclick = () => {
            let value = btn.getAttribute("data-goal");
            if (value === "otro") {
                otherDiv.style.display = "block";
                document.getElementById("otherGoalText").onchange = () => {
                    onboardingData.goal = document.getElementById("otherGoalText").value;
                };
            } else {
                onboardingData.goal = value;
            }
        };
    });
}

window.completeOnboarding = function() {
    if (currentUser) {
        currentUser.onboardingCompleted = true;
        currentUser.onboardingData = onboardingData;
        saveUserData();
    }
    const overlay = document.getElementById("onboardingOverlay");
    if (overlay) overlay.remove();
    showWelcomeOverlay();
    syncUI();
};

window.skipOnboarding = function() {
    if (currentUser) {
        currentUser.onboardingCompleted = true;
        saveUserData();
    }
    const overlay = document.getElementById("onboardingOverlay");
    if (overlay) overlay.remove();
    showWelcomeOverlay();
    syncUI();
};

// ==================== UI ====================
function updateAllAvatars() {
    const url = currentUser?.avatar || DEFAULT_AVATAR;
    const homeAvatar = document.getElementById("homeAvatar");
    const profileAvatar = document.getElementById("profileAvatar");
    if (homeAvatar) homeAvatar.src = url;
    if (profileAvatar) profileAvatar.src = url;
}

function syncUI() {
    if (!currentUser) return;

    updateAllAvatars();

    const welcomeEl = document.getElementById("welcomeName");
    if (welcomeEl) welcomeEl.innerText = `¡Hola, ${currentUser.name || "JaPi"}!`;

    const streakDaysEl = document.getElementById("streakDays");
    if (streakDaysEl) streakDaysEl.innerText = currentUser.streak || 15;

    const streakMsgEl = document.getElementById("streakMessage");
    if (streakMsgEl) {
        streakMsgEl.innerHTML = currentUser.streak >= 7 ? "🔥 ¡Racha increíble!" : "¡Estás en racha, JaPi!";
    }

    renderHabitsList();

    const profileNameEl = document.getElementById("profileDisplayName");
    if (profileNameEl) profileNameEl.value = currentUser.name;

    renderProgress();
    renderCommunity();
    loadNotificationSettings();
    renderChartBars();
    updateMotivationalMessage();
}

function loadNotificationSettings() {
    if (!currentUser) return;
    const settings = currentUser.notificationSettings || {};
    const habitsCheck = document.getElementById("notifyHabits");
    const streakCheck = document.getElementById("notifyStreak");
    const communityCheck = document.getElementById("notifyCommunity");
    const promosCheck = document.getElementById("notifyPromos");

    if (habitsCheck) habitsCheck.checked = settings.habits !== false;
    if (streakCheck) streakCheck.checked = settings.streak !== false;
    if (communityCheck) communityCheck.checked = settings.community === true;
    if (promosCheck) promosCheck.checked = settings.promos === true;
}

// ==================== GRÁFICA DE BARRAS MEJORADA ====================
function renderChartBars() {
    const container = document.getElementById("chartBarsContainer");
    if (!container || !currentUser) return;

    const habits = currentUser.habits || [];
    if (habits.length === 0) {
        container.innerHTML = "<p style='text-align:center;color:var(--muted);padding:20px;'>Añade hábitos para ver tu progreso</p>";
        return;
    }

    container.innerHTML = "";
    habits.forEach(habit => {
        let percent = Math.min(100, (habit.value / habit.goalNum) * 100);
        const barItem = document.createElement("div");
        barItem.className = "chart-bar-item";
        barItem.innerHTML = `
        <div class="chart-bar-label" title="${escapeHtml(habit.name)}">${habit.icon || ""} ${habit.name.length > 10 ? habit.name.substring(0,8)+".." : habit.name}</div>
        <div class="chart-bar-track">
        <div class="chart-bar-fill" style="width:${percent}%">${percent >= 25 ? Math.round(percent)+"%" : ""}</div>
        </div>
        <div class="chart-bar-percent">${Math.round(percent)}%</div>
        `;
        container.appendChild(barItem);
    });
}

function updateMotivationalMessage() {
    const container = document.getElementById("motivationalMessage");
    if (!container || !currentUser) return;

    const habits = currentUser.habits || [];
    if (habits.length === 0) {
        container.innerHTML = `<i class="fa-solid fa-star"></i><p>✨ ¡Añade tu primer hábito y comienza tu viaje! ✨</p>`;
        return;
    }

    const avgProgress = habits.reduce((sum, habit) => {
        return sum + Math.min(100, (habit.value / habit.goalNum) * 100);
    }, 0) / habits.length;

    let message = "";
    let icon = "fa-star";

    if (avgProgress >= 80) {
        message = "🏆 ¡Maestro de los hábitos! Eres una inspiración.";
        icon = "fa-trophy";
    } else if (avgProgress >= 60) {
        message = "🔥 ¡Racha imparable! No te detengas.";
        icon = "fa-fire";
    } else if (avgProgress >= 40) {
        message = "⭐ ¡Mitad del camino! Eres increíble.";
        icon = "fa-star";
    } else if (avgProgress >= 20) {
        message = "💪 ¡Vas por buen camino! Sigue así.";
        icon = "fa-chart-line";
    } else {
        message = "🌱 ¡Empieza hoy! Cada pequeño paso cuenta.";
        icon = "fa-seedling";
    }

    container.innerHTML = `<i class="fa-solid ${icon}"></i><p>${message}</p>`;
}

// ==================== HÁBITOS ====================
function renderHabitsList() {
    const container = document.getElementById("habitsListContainer");
    if (!container) return;

    if (!currentUser.habits || currentUser.habits.length === 0) {
        container.innerHTML = "<p style='text-align:center;padding:20px;color:var(--muted);'>Aún no hay hábitos. Crea uno nuevo ➕</p>";
        return;
    }

    container.innerHTML = "";
    currentUser.habits.forEach((habit, idx) => {
        const habitCard = document.createElement("div");
        habitCard.className = "habit-card";
        habitCard.innerHTML = `
        <div class="habit-left">
        <div class="habit-icon ${habit.iconClass || 'custom-habit-icon'}">${habit.icon || "⭐"}</div>
        <div class="habit-info">
        <h4>${escapeHtml(habit.name)}</h4>
        <span>Meta: ${habit.meta}</span>
        </div>
        </div>
        <div class="habit-actions">
        <div class="counter">
        <button onclick="changeHabitValue(${idx}, -1)">-</button>
        <span id="habit_val_${idx}">${habit.value}</span>
        <button onclick="changeHabitValue(${idx}, 1)">+</button>
        </div>
        <button class="delete-habit-btn" onclick="deleteHabit(${idx})" title="Eliminar hábito">
        <i class="fa-solid fa-trash-can"></i>
        </button>
        </div>
        `;
        container.appendChild(habitCard);
    });
}

window.changeHabitValue = function(habitIndex, delta) {
    if (!currentUser || !currentUser.habits[habitIndex]) return;

    let newVal = currentUser.habits[habitIndex].value + delta;
    if (newVal < 0) newVal = 0;
    currentUser.habits[habitIndex].value = newVal;

    const habit = currentUser.habits[habitIndex];
    if (delta === 1 && newVal >= habit.goalNum && (newVal - delta) < habit.goalNum) {
        currentUser.streak = (currentUser.streak || 15) + 1;
        showToast("🎉 ¡Has completado tu meta! +1 día de racha");
    }

    const spanElem = document.getElementById(`habit_val_${habitIndex}`);
    if (spanElem) spanElem.innerText = newVal;

    saveUserData();
    renderProgress();
    renderChartBars();
    updateMotivationalMessage();
    syncUI();
};

window.deleteHabit = function(habitIndex) {
    if (!currentUser || !currentUser.habits[habitIndex]) return;

    if (confirm(`¿Eliminar el hábito "${currentUser.habits[habitIndex].name}"?`)) {
        currentUser.habits.splice(habitIndex, 1);
        saveUserData();
        renderHabitsList();
        renderProgress();
        renderChartBars();
        updateMotivationalMessage();
        showToast("🗑 Hábito eliminado");
    }
};

window.addCustomHabit = function() {
    const name = document.getElementById("newHabitName").value.trim();
    const category = document.getElementById("newHabitCategory").value;
    let goal = parseInt(document.getElementById("newHabitGoal").value);

    if (!name) {
        alert("✨ Escribe un nombre para el hábito");
        return;
    }
    if (isNaN(goal) || goal < 1) goal = 1;

    let icon = "⭐";
    let metaUnit = "";
    if (category === "Ejercicio") {
        icon = "💪";
        metaUnit = "veces";
    } else if (category === "Bienestar") {
        icon = "🧘";
        metaUnit = "min";
    } else {
        icon = "🥗";
        metaUnit = "unidades";
    }

    const newHabit = {
        id: "habit_" + Date.now(),
        name: name,
        icon: icon,
        iconClass: "custom-habit-icon",
        meta: `${goal} ${metaUnit}`,
        unit: metaUnit,
        value: 0,
        goalNum: goal,
        category: category
    };

    if (!currentUser.habits) currentUser.habits = [];
    currentUser.habits.push(newHabit);
    saveUserData();

    document.getElementById("newHabitName").value = "";
    document.getElementById("newHabitGoal").value = "1";

    showToast("✅ Actividad guardada correctamente");
    showScreen('home');
    syncUI();
};

function renderProgress() {
    const progressDiv = document.getElementById("progressDynamic");
    if (!progressDiv || !currentUser) return;

    if (currentUser.habits.length === 0) {
        progressDiv.innerHTML = "<p class='text-muted' style='text-align:center;'>No hay hábitos para mostrar progreso.</p>";
        return;
    }

    progressDiv.innerHTML = "";
    currentUser.habits.forEach(habit => {
        let percent = Math.min(100, (habit.value / habit.goalNum) * 100);
        const card = document.createElement("div");
        card.className = "progress-card";
        card.innerHTML = `
        <h4>${escapeHtml(habit.name)} ${habit.icon || ""}</h4>
        <div class="progress">
        <div class="progress-bar" style="width:${percent}%; background:linear-gradient(90deg,#4facfe,#00f2fe);"></div>
        </div>
        <small class="text-muted">${habit.value} / ${habit.goalNum} ${habit.meta.split(" ")[0] || "unidades"}</small>
        `;
        progressDiv.appendChild(card);
    });
}

// ==================== COMUNIDAD ====================
function renderCommunity() {
    const container = document.getElementById("communityPostsContainer");
    if (!container) return;

    if (globalCommunityPosts.length === 0) {
        container.innerHTML = "<p style='text-align:center;padding:20px;color:var(--muted);'>✨ Sé el primero en publicar algo ✨</p>";
        return;
    }

    container.innerHTML = "";
    globalCommunityPosts.forEach((post, idx) => {
        const postDiv = document.createElement("div");
        postDiv.className = "community-card";
        postDiv.innerHTML = `
        <div class="community-top">
        <img src="${post.avatar}" alt="avatar">
        <div>
        <strong>${escapeHtml(post.author)}</strong>
        <p style="font-size:12px;color:var(--muted);margin:0;">${escapeHtml(post.time)}</p>
        </div>
        </div>
        <p>${escapeHtml(post.text)}</p>
        <button class="post-menu" onclick="togglePostMenu(event, ${idx})">
        <i class="fa-solid fa-ellipsis-vertical"></i>
        </button>
        <div class="post-menu-dropdown" id="postMenu_${idx}">
        <button onclick="deletePost(${idx})"><i class="fa-solid fa-trash"></i> Eliminar</button>
        </div>
        `;
        container.appendChild(postDiv);
    });
}

window.togglePostMenu = function(event, postIndex) {
    event.stopPropagation();
    const menu = document.getElementById(`postMenu_${postIndex}`);

    document.querySelectorAll('.post-menu-dropdown').forEach(m => {
        if (m.id !== `postMenu_${postIndex}`) {
            m.style.display = "none";
        }
    });

    menu.style.display = menu.style.display === "block" ? "none" : "block";
};

window.deletePost = function(postIndex) {
    if (confirm("¿Eliminar este comentario?")) {
        globalCommunityPosts.splice(postIndex, 1);
        saveUserData();
        renderCommunity();
        showToast("🗑 Comentario eliminado");
    }
};

window.publishCommunityPost = function() {
    const input = document.getElementById("newPostText");
    const text = input.value.trim();

    if (!text) {
        alert("💬 Escribe algo para compartir con la comunidad");
        return;
    }

    const authorName = currentUser ? currentUser.name : (guestMode ? "Invitado" : "Anónimo");
    const authorAvatar = currentUser?.avatar || DEFAULT_AVATAR;

    globalCommunityPosts.unshift({
        id: Date.now(),
                                 author: authorName,
                                 avatar: authorAvatar,
                                 text: text,
                                 time: "Hace unos segundos"
    });

    if (globalCommunityPosts.length > 30) globalCommunityPosts.pop();

    saveUserData();
    input.value = "";
    renderCommunity();
    showToast("📢 Mensaje publicado");
};

// ==================== PERFIL ====================
window.updateProfileName = function() {
    const newName = document.getElementById("profileDisplayName").value.trim();
    if (!newName) {
        alert("📝 Ingresa un nombre válido");
        return;
    }
    currentUser.name = newName;
    saveUserData();
    syncUI();
    showToast("✅ Nombre actualizado");
};

window.updateAvatar = function() {
    const newAvatarUrl = document.getElementById("avatarUrlInput").value.trim();
    if (!newAvatarUrl) {
        alert("📷 Ingresa una URL válida para la foto de perfil");
        return;
    }
    currentUser.avatar = newAvatarUrl;
    saveUserData();
    updateAllAvatars();
    showToast("✅ Foto de perfil actualizada");
    document.getElementById("avatarUrlInput").value = "";
};

window.saveNotificationSettings = function() {
    if (!currentUser) return;
    currentUser.notificationSettings = {
        habits: document.getElementById("notifyHabits")?.checked || false,
        streak: document.getElementById("notifyStreak")?.checked || false,
        community: document.getElementById("notifyCommunity")?.checked || false,
        promos: document.getElementById("notifyPromos")?.checked || false
    };
    saveUserData();
    showToast("🔔 Preferencias guardadas");
};

window.updateProfileEmail = function() {
    const newEmail = document.getElementById("editEmail").value.trim();
    if (!newEmail) {
        alert("📧 Escribe un correo válido");
        return;
    }
    if (!guestMode && currentUser && currentUser.email !== "guest@japi.app") {
        localStorage.removeItem(`japi_user_${currentUser.email}`);
        currentUser.email = newEmail;
        saveUserData();
        alert("✉️ Correo actualizado. Vuelve a iniciar sesión.");
        logout();
    } else {
        alert("👤 El modo invitado no permite cambiar el correo. Regístrate para guardar cambios.");
    }
    document.getElementById("editEmail").value = "";
};

window.updateProfilePassword = function() {
    const newPass = document.getElementById("editPassword").value.trim();
    if (!newPass) {
        alert("🔒 Ingresa una nueva contraseña");
        return;
    }
    if (!guestMode && currentUser && currentUser.email !== "guest@japi.app") {
        currentUser.password = newPass;
        saveUserData();
        alert("🔐 Contraseña actualizada correctamente");
        document.getElementById("editPassword").value = "";
    } else {
        alert("👤 Modo invitado: no puedes cambiar la contraseña. Crea una cuenta.");
    }
};

window.confirmDeleteAccount = function() {
    if (confirm("⚠️ ¿Estás seguro de eliminar tu cuenta permanentemente? Todos tus hábitos y datos se perderán.")) {
        if (currentUser && !guestMode && currentUser.email !== "guest@japi.app") {
            localStorage.removeItem(`japi_user_${currentUser.email}`);
        }
        if (guestMode) {
            localStorage.removeItem("japi_guest_data");
        }
        alert("🗑 Cuenta eliminada");
        logout();
    }
};

// ==================== CHATBOT ====================
window.sendChatMessage = function() {
    const input = document.getElementById("chatbotInput");
    const message = input.value.trim();
    if (!message) return;

    addChatMessage(message, "user");
    input.value = "";

    setTimeout(() => {
        let response = getBotResponse(message.toLowerCase());
        addChatMessage(response, "bot");
    }, 500);
};

function addChatMessage(text, sender) {
    const messagesContainer = document.getElementById("chatbotMessages");
    const messageDiv = document.createElement("div");
    messageDiv.className = `chat-message ${sender}`;
    messageDiv.innerHTML = `<div class="message-bubble">${escapeHtml(text)}</div>`;
    messagesContainer.appendChild(messageDiv);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

function getBotResponse(message) {
    if (message.includes("hábito") || message.includes("habito") || message.includes("agregar")) {
        return "Para agregar un hábito, ve a la pantalla de inicio y presiona '+ Nuevo' o 'Registrar nueva actividad'. Allí podrás poner nombre, categoría y meta diaria. ¡Empieza hoy mismo! 💪";
    } else if (message.includes("racha") || message.includes("streak")) {
        return "La racha (streak) aumenta cada día que completas todas tus metas. Cada vez que completas una meta, sumas +1 día. ¡Mantén tu racha activa! 🔥";
    } else if (message.includes("perfil") || message.includes("editar")) {
        return "Puedes editar tu perfil en Configuración > Cuenta. Allí puedes cambiar nombre, correo, contraseña y foto de perfil. ¡Personaliza tu cuenta! ✨";
    } else if (message.includes("notificación") || message.includes("notificacion")) {
        return "En Configuración > Notificaciones puedes activar o desactivar los recordatorios de hábitos, racha, comunidad y promociones. Ajusta según tus preferencias. 🔔";
    } else if (message.includes("comunidad") || message.includes("publicar")) {
        return "En la sección Comunidad puedes compartir tus logros con otros usuarios. Escribe tu mensaje y presiona 'Publicar'. ¡Inspira a otros! 🌟";
    } else if (message.includes("hola") || message.includes("buenas")) {
        return "¡Hola! 👋 Soy el asistente virtual de JaPi. ¿En qué puedo ayudarte? Puedes preguntarme sobre hábitos, racha, perfil, notificaciones o comunidad.";
    } else if (message.includes("gracias")) {
        return "¡De nada! 😊 Estoy aquí para ayudarte. ¡Sigue construyendo hábitos positivos!";
    } else if (message.includes("eliminar") || message.includes("borrar")) {
        return "Para eliminar un hábito, ve a la pantalla principal y haz clic en el botón de la papelera 🗑️. Para eliminar comentarios en comunidad, usa los tres puntos ⋮";
    } else {
        return "Gracias por tu mensaje. 📝 Puedes consultarme sobre: hábitos, racha, editar perfil, notificaciones, comunidad o cómo eliminar hábitos. ¿Necesitas ayuda con algo específico?";
    }
}

window.askFAQ = function(question) {
    addChatMessage(question, "user");
    setTimeout(() => {
        let response = getBotResponse(question.toLowerCase());
        addChatMessage(response, "bot");
    }, 300);
};

// ==================== SUBCATEGORÍAS ====================
window.toggleCategory = function(categoryId) {
    const content = document.getElementById(categoryId);
    const arrow = document.getElementById(categoryId.replace('Section', 'Arrow'));

    if (content.style.display === "none" || content.style.display === "") {
        content.style.display = "block";
        if (arrow) arrow.style.transform = "rotate(180deg)";
    } else {
        content.style.display = "none";
        if (arrow) arrow.style.transform = "rotate(0deg)";
    }
};

// ==================== AUTENTICACIÓN ====================
window.handleLogin = function() {
    const email = document.getElementById("loginEmail").value.trim();
    const pass = document.getElementById("loginPass").value;

    if (!email) {
        alert("📧 Ingresa tu correo electrónico");
        return;
    }

    const storedUser = localStorage.getItem(`japi_user_${email}`);
    if (storedUser) {
        const userObj = JSON.parse(storedUser);
        if (userObj.password === pass) {
            loadUserData(email);
            guestMode = false;
            syncUI();
            hideSplash();
            showBottomNav();
            if (!currentUser.onboardingCompleted) {
                showOnboarding();
            } else {
                showWelcomeOverlay();
            }
            showScreen('home');
            document.getElementById("loginEmail").value = "";
            document.getElementById("loginPass").value = "";
        } else {
            alert("❌ Contraseña incorrecta");
        }
    } else {
        alert("⚠️ Usuario no registrado. Regístrate primero.");
    }
};

window.handleRegister = function() {
    const email = document.getElementById("regEmail").value.trim();
    const name = document.getElementById("regName").value.trim();
    const pass = document.getElementById("regPass").value;
    const confirm = document.getElementById("regConfirm").value;

    if (!email || !name || !pass) {
        alert("📝 Completa todos los campos");
        return;
    }
    if (pass !== confirm) {
        alert("🔑 Las contraseñas no coinciden");
        return;
    }
    if (localStorage.getItem(`japi_user_${email}`)) {
        alert("📧 El correo ya está registrado. Inicia sesión.");
        return;
    }

    const newUser = {
        email: email,
        name: name,
        password: pass,
        streak: 15,
        habits: JSON.parse(JSON.stringify(defaultHabits)),
        avatar: DEFAULT_AVATAR,
        notificationSettings: {
            habits: true,
            streak: true,
            community: false,
            promos: false
        },
        onboardingCompleted: false
    };

    localStorage.setItem(`japi_user_${email}`, JSON.stringify(newUser));
    loadUserData(email);
    guestMode = false;
    syncUI();
    hideSplash();
    showBottomNav();
    showOnboarding();
    showScreen('home');

    document.getElementById("regEmail").value = "";
    document.getElementById("regName").value = "";
    document.getElementById("regPass").value = "";
    document.getElementById("regConfirm").value = "";
};

window.guestLogin = function() {
    loadGuest();
    syncUI();
    hideSplash();
    showBottomNav();
    showScreen('home');
    showToast("👋 Continuando como invitado");
};

window.logout = function() {
    if (confirm("¿Cerrar sesión?")) {
        currentUser = null;
        guestMode = false;
        hideBottomNav();

        document.querySelectorAll('input').forEach(input => {
            if (input) input.value = '';
        });

            showScreen('login');

            const splash = document.getElementById("splashScreen");
            if (splash) {
                splash.style.display = "flex";
                splash.style.opacity = "1";
                setTimeout(() => {
                    hideSplash();
                }, 1000);
            }
    }
};

window.sendRecovery = function() {
    const email = document.getElementById("recoveryEmail").value.trim();
    if (!email) {
        alert("📧 Ingresa tu correo para recuperar contraseña");
        return;
    }
    alert(`📨 Se ha enviado un enlace de restauración a ${email}`);
    showScreen('login');
    document.getElementById("recoveryEmail").value = "";
};

// ==================== NAVEGACIÓN ====================
window.showScreen = function(screenId, navElement) {
    document.querySelectorAll('.screen').forEach(screen => {
        screen.classList.remove('active');
    });

    const targetScreen = document.getElementById(screenId);
    if (targetScreen) {
        targetScreen.classList.add('active');
    }

    if (navElement && typeof navElement.classList !== 'undefined') {
        document.querySelectorAll('.nav-item').forEach(item => {
            item.classList.remove('active');
        });
        navElement.classList.add('active');
    }

    if (screenId === 'home' || screenId === 'progress' || screenId === 'community' || screenId === 'profile') {
        if (currentUser) syncUI();
    }

    if (screenId === 'profile') {
        const accountSection = document.getElementById("accountSection");
        const notificationsSection = document.getElementById("notificationsSection");
        const helpSection = document.getElementById("helpSection");
        const accountArrow = document.getElementById("accountArrow");
        const notificationsArrow = document.getElementById("notificationsArrow");
        const helpArrow = document.getElementById("helpArrow");

        if (accountSection) accountSection.style.display = "none";
        if (notificationsSection) notificationsSection.style.display = "none";
        if (helpSection) helpSection.style.display = "none";
        if (accountArrow) accountArrow.style.transform = "rotate(0deg)";
        if (notificationsArrow) notificationsArrow.style.transform = "rotate(0deg)";
        if (helpArrow) helpArrow.style.transform = "rotate(0deg)";

        if (currentUser) {
            const nameInput = document.getElementById("profileDisplayName");
            if (nameInput) nameInput.value = currentUser.name;
        }
    }

    if (screenId === 'progress' && currentUser) {
        renderChartBars();
        updateMotivationalMessage();
    }
};

// ==================== UTILIDADES ====================
function escapeHtml(str) {
    if (!str) return '';
    return str.replace(/[&<>]/g, function(m) {
        if (m === '&') return '&amp;';
        if (m === '<') return '&lt;';
        if (m === '>') return '&gt;';
        return m;
    });
}

function showToast(message) {
    let toast = document.getElementById('dynamicToast');
    if (!toast) {
        toast = document.createElement('div');
        toast.id = 'dynamicToast';
        toast.style.cssText = 'position:fixed;bottom:100px;left:50%;transform:translateX(-50%);background:#1e293b;color:white;padding:10px 20px;border-radius:40px;font-size:0.8rem;z-index:9999;transition:opacity 0.3s;pointer-events:none;white-space:nowrap;font-family:Poppins,sans-serif;';
        document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.style.opacity = '1';
    setTimeout(() => {
        toast.style.opacity = '0';
    }, 2000);
}

// ==================== INICIALIZACIÓN ====================
function init() {
    loadCommunityPosts();

    const session = localStorage.getItem("japi_current_session");
    if (session) {
        try {
            const ses = JSON.parse(session);
            if (ses.guest) {
                loadGuest();
            } else if (ses.email) {
                loadUserData(ses.email);
            } else {
                loadGuest();
            }
        } catch(e) {
            loadGuest();
        }
    } else {
        loadGuest();
    }

    syncUI();
    showScreen('login');
    hideBottomNav();
    hideSplash();
}

document.addEventListener('DOMContentLoaded', init);
