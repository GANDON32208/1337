# Helldivers 2 — За Демократию ★

Одностраничный фанатский сайт о **Helldivers 2** с плавными анимациями в духе Apple: пружинистые появления, parallax на hero, матовое «стекло» в шапке и переключатель фракций с переезжающей плашкой.

**[Открыть сайт →](https://gandon32208.github.io/1337/)**

![Статус](https://img.shields.io/badge/GitHub%20Pages-live-ffd60a?style=flat-square&labelColor=111)
![HTML](https://img.shields.io/badge/HTML5-single%20page-e34f26?style=flat-square&labelColor=111)
![CSS](https://img.shields.io/badge/CSS-custom%20animations-264de4?style=flat-square&labelColor=111)
![JS](https://img.shields.io/badge/JS-zero%20dependencies-f7df1e?style=flat-square&labelColor=111)

---

## Скриншоты

| Hero | Манифест |
| --- | --- |
| ![Hero](screenshots/hero.png) | ![Манифест](screenshots/war.png) |

| Стратагемы | Фракции |
| --- | --- |
| ![Стратагемы](screenshots/stratagems.png) | ![Фракции](screenshots/enemies.png) |

![CTA](screenshots/join.png)

---

## Что внутри

- **Hero-экран** — звёздное небо, оранжевая планета и каскадное появление заголовка «За Демократию.»; при скролле контент уходит вверх, планета поднимается, а шапка становится стеклянной (`backdrop-filter`).
- **Манифест** — «Свобода. Демократия. Управляемая.» с пословным появлением и стаггером цифр (4 бойца, 3 фракции, 2 платформы, 100% демократии).
- **Стратагемы** — 6 карточек (Eagle, орбитальный лазер, подкрепление, снабжение, SOS, залп 380 мм) с подъёмом при наведении и сжатием при нажатии.
- **Три фракции** — сегментированный переключатель как в iOS: плашка переезжает к активному табу, цвет акцента меняется под фракцию (Терминиды / Автоматы / Просветлённые). Работает с клавиатуры: `←` `→` `Home` `End`.
- **CTA** — кнопка «Вступить в отряд» меняет текст на «Вы в отряде ✓» и показывает подтверждение.

## Анимации и доступность

- Только `transform` и `opacity` — анимации идут на композиторе.
- Кастомные кривые: `cubic-bezier(0.23, 1, 0.32, 1)` для появлений, `cubic-bezier(0.77, 0, 0.175, 1)` для скролл-подсказки.
- `prefers-reduced-motion: reduce` — движение заменяется мягкими фейдами.
- `prefers-reduced-transparency: reduce` — стеклянная шапка становится непрозрачной.
- Ховер-эффекты только на устройствах с мышью (`hover: hover` + `pointer: fine`).
- Skip-ссылка, `:focus-visible`, `aria`-атрибуты табов и `noscript`-фолбэк.

## Структура

```
1337/
├── index.html      # разметка страницы
├── style.css       # стили и анимации
├── app.js          # reveal, parallax, табы, кнопка CTA
└── screenshots/    # скриншоты для README
```

## Запуск

Без сборки и зависимостей — просто открой `index.html` в браузере или подними любой статический сервер:

```bash
npx serve .
```

## Дисклеймер

Фанатский проект. Helldivers 2 — торговая марка Arrowhead Game Studios и Sony Interactive Entertainment. Сайт не связан с правообладателями.
