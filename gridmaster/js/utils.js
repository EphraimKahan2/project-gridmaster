const setDisplay = (el, displayType) => {
    if (el) el.style.display = displayType;
};

const toggleClass = (el, addClass, removeClass) => {
    if (el) {
        el.classList.remove(removeClass);
        el.classList.add(addClass);
    }
};

const formatTime = (seconds, icon) => {
    const min = Math.floor(seconds / 60);
    const sec = seconds % 60;
    return `${icon} ${min}:${sec < 10 ? "0" : ""}${sec}`;
};