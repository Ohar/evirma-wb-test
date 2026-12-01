# Wildberries Media Downloader

Тестовое задание: React-приложение для скачивания фотографий и видео товара по артикулу.
Требования и результаты исследования WB записаны в [AGENTS.md](AGENTS.md).

Сейчас в репозитории стартовый шаблон React + TypeScript + Vite и релизная инфраструктура.
Функциональность скачивания медиа ещё не реализована.

## Разработка

Требуются Node.js 24.20.0 (см. `.nvmrc`), npm и авторизованный GitHub CLI `gh`.

```sh
npm ci
npm run dev
```

| Команда | Назначение |
| --- | --- |
| `npm run lint` | Oxlint, ESLint Stylistic и лимиты текстовых файлов |
| `npm run typecheck` | Проверка TypeScript |
| `npm run build` | Проверка типов и production-сборка в `dist` |
| `npm run check` | Линтер, сборка и тесты, если добавлен скрипт `test` |
| `npm run preview` | Локальный просмотр production-сборки |
| `npm run release:verify -- v0.0.0` | Проверка тега против package.json и lock-файла |

Конфигурация [.oxlintrc.json](.oxlintrc.json) проверяет React и TypeScript, циклы импортов,
отсутствие `any` и non-null assertions. ESLint Stylistic запущен как JS-плагин Oxlint:
он проверяет отсутствие точек с запятой, разделители членов типов, пустые строки около
объявлений функций и максимум 100 символов в строке. Oxlint ограничивает JS/TS-файлы
1000 строками, включая пустые строки и комментарии.
Для CSS, HTML, Markdown, JSON, YAML, SQL и других вручную поддерживаемых текстовых файлов
те же лимиты проверяет `scripts/check-style-width.mjs`. Lock-файл и генерируемые файлы
исключены. Эти проверки выполняются локально и в CI через `npm run check`.

Правила об ответственности слоёв FSD и проверке внешних данных остаются в AGENTS.md:
их нельзя надёжно выразить текущими правилами Oxlint без собственного анализатора.
Для релиза добавлен `semver`: он проверяет корректность версии тега.
Публикацию выполняют GitHub Actions, пакет `gh-pages` для этого не требуется.

## GitHub Pages

Адрес сайта после первого успешного релиза:
[ohar.github.io/evirma-wb-test](https://ohar.github.io/evirma-wb-test/).

Vite использует `base: '/evirma-wb-test/'`. Релизный workflow получает актуальный базовый путь
из `actions/configure-pages` и передаёт его через `VITE_BASE_PATH`.
Для собственного домена можно передать `/`, для другого репозитория — его путь.

В репозитории Pages включён с источником `GitHub Actions` (`build_type: workflow`).
Environment `github-pages` разрешает публикацию только из тегов `v*`.
Настройки применены через `gh api`. Репозиторий публичный, HTTPS включён.

## Работа с GitHub через gh

Один раз на рабочем компьютере настройте авторизацию и shell-alias:

```sh
gh auth status
gh auth setup-git
gh alias set git --shell 'git "$@"'
```

Alias `gh git` запускает установленный Git для передачи коммитов и тегов.
Авторизацию Git получает через credential helper GitHub CLI, токен в проект не записывается.
Все обращения к GitHub выполняются через `gh`. Локальные `git add` и `git commit` допустимы.
Если alias `git` уже существует, проверьте его через `gh alias list` перед настройкой.

## Выпуск версии

Рабочее дерево должно быть чистым, изменения предварительно закоммичены в `master`.
Первый коммит с релизной инфраструктурой должен включать оба workflow и новые скрипты.

```sh
npm version patch
gh git push --atomic origin master --follow-tags
```

Для другой величины изменения используйте `npm version minor` или `npm version major`.
`preversion` сначала запускает `npm run check`. При ошибке версия не повышается.
Затем npm обновляет `package.json` и `package-lock.json`, создаёт коммит и тег `vX.Y.Z`.
Команда push отправляет ветку и связанные аннотированные теги атомарно.
`npm version` сам по себе ничего не отправляет в GitHub.

Workflow [release.yml](.github/workflows/release.yml) запускается только при push тега `v*`:

1. Забирает код именно из тега и устанавливает зависимости через `npm ci`.
2. Проверяет SemVer и совпадение версии тега с package.json и обеими версиями в lock-файле.
3. Запускает линтер, проверку типов, production-сборку и имеющиеся тесты.
4. Загружает `dist` как Pages-артефакт и публикует его в environment `github-pages`.

Повреждённый тег или ошибка проверки останавливают публикацию. Деплои выполняются последовательно.
Workflow [ci.yml](.github/workflows/ci.yml) проверяет push веток и PR без публикации сайта.
Существующие опубликованные теги не перемещайте: исправления выпускайте следующей версией.

Проверить состояние релиза:

```sh
gh run list --workflow release.yml --limit 5
gh run watch RUN_ID --exit-status
gh api repos/Ohar/evirma-wb-test/pages
```

Права на запись Pages и OIDC выдаются только deploy-job. Секреты для публикации добавлять не нужно.
Версии сторонних Actions закреплены по SHA. `dist` не коммитится в репозиторий.
