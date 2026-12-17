// ==UserScript==
// @name         X Timeline Jump
// @namespace    x-timeline-jump
// @version      1.0
// @description  X 타임라인 특정 시간으로 이동
// @match        https://x.com/*
// @match        https://twitter.com/*
// @grant        none
// @run-at       document-idle
// ==/UserScript==

(function () {
    'use strict';

    let running = false;

    const panel = document.createElement('div');

    panel.style.cssText = `
        position: fixed;
        bottom: 30px;
        right: 25px;
        z-index: 99999;
        background: #16181c;
        color: #fff;
        padding: 18px;
        border: 1px solid #536471;
        border-radius: 15px;
        width: 260px;
        font-size: 14px;
        box-shadow: 0 4px 20px #0005;
    `;

    panel.innerHTML = `
        <strong>🕒 X Timeline Jump</strong>
        <br><br>
        <input id="xtj-date" type="datetime-local"
            style="width:100%;padding:8px;
            color-scheme:dark;box-sizing:border-box;">
        <br><br>
        <button id="xtj-start">이동하기</button>
        <button id="xtj-stop">중단</button>
        <br><br>
        <button id="xtj-save">현재 시각 저장</button>
        <button id="xtj-load">불러오기</button>
        <br><br>
        <div id="xtj-status">대기 중</div>
    `;

    document.body.appendChild(panel);

    panel.querySelectorAll('button').forEach(btn => {
        btn.style.cssText = `
            background:#1d9bf0;
            color:white;
            border:none;
            border-radius:8px;
            padding:8px 10px;
            cursor:pointer;
            margin:2px;
        `;
    });

    const input = panel.querySelector('#xtj-date');
    const status = panel.querySelector('#xtj-status');

    function localTime(date) {
        return new Date(
            date.getTime() - date.getTimezoneOffset() * 60000
        ).toISOString().slice(0, 16);
    }

    const initial = new Date();
    initial.setHours(3, 0, 0, 0);

    input.value =
        localStorage.getItem('xtj-saved-time')
        || localTime(initial);

    panel.querySelector('#xtj-save').onclick = () => {
        input.value = localTime(new Date());
        localStorage.setItem('xtj-saved-time', input.value);
        status.textContent = '현재 시각 저장 완료';
    };

    panel.querySelector('#xtj-load').onclick = () => {
        const saved = localStorage.getItem('xtj-saved-time');

        if (saved) {
            input.value = saved;
            status.textContent = '저장된 시각 불러오기 완료';
        } else {
            status.textContent = '저장된 시각 없음';
        }
    };

    panel.querySelector('#xtj-stop').onclick = () => {
        running = false;
        status.textContent = '탐색 중단';
    };

    panel.querySelector('#xtj-start').onclick = async () => {

        if (running) return;

        const target = new Date(input.value);

        if (isNaN(target.getTime())) {
            status.textContent = '날짜와 시간을 선택해 줘';
            return;
        }

        const checked = new Set();

        let consecutive = 0;
        let candidate = null;

        running = true;

        for (let i = 0; i < 300 && running; i++) {

            const posts = document.querySelectorAll('article');

            for (const post of posts) {

                if (post.querySelector('[data-testid="socialContext"]')) {
                    continue;
                }

                const time = post.querySelector('time');
                const link = time?.closest('a');

                if (!time || !link || checked.has(link.href)) {
                    continue;
                }

                checked.add(link.href);

                const date = new Date(time.dateTime);

                status.textContent =
                    '탐색 중: ' + date.toLocaleString('ko-KR');

                if (date <= target) {
                    if (consecutive === 0) {
                        candidate = link.href;
                    }

                    consecutive++;
                } else {
                    consecutive = 0;
                    candidate = null;
                }

                if (consecutive >= 3) {

                    const found = [...document.querySelectorAll('article')]
                        .find(el =>
                            el.querySelector('time')
                                ?.closest('a')?.href === candidate
                        ) || post;

                    found.scrollIntoView({
                        behavior: 'smooth',
                        block: 'center'
                    });

                    found.style.outline = '3px solid #1d9bf0';

                    status.textContent = '✅ 목표 시각 도달';
                    running = false;
                    return;
                }
            }

            window.scrollBy(0, window.innerHeight * 0.8);

            await new Promise(resolve => setTimeout(resolve, 300));
        }

        if (running) {
            status.textContent = '탐색 한도 도달';
        }

        running = false;
    };

})();
