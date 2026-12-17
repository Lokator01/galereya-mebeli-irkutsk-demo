# Происхождение изображений и материалов

Демонстрационная концепция для «Галереи Мебели», Иркутск. Не официальный сайт. **Визуализации не являются фотографиями салона, товара в наличии или выполненного заказа.**

| Ресурс в проекте | Источник / способ создания | Как подписывать / условия |
|---|---|---|
| Рисунок на обложке фотоальбома и схема около приглашения в планировщик | Оригинальный плоский рисунок и план, созданные для демо; `src/site/album-art.ts`, `src/site/index.ts`. Не фотографии салона. | Подписывать как обложку альбома или схему. |
| Интерьер и поверхности конфигуратора | Собственная параметрическая мебель и элементы комнаты из `src/scene/`; древесина, камень и другие поверхности генерируются локально в `surfaces.ts`. Не импортировались готовые кухни/модели референсов. | «3D-концепт»; не рабочий чертёж для производства. |
| Фронтальные рисунки, фактурные образцы и разрезы в `docs/concepts.html` | Созданные для сравнения SVG-полигоны / CSS; световые грани рассчитаны в самом документе. | Эскизы интерфейса; не вырезки из сайтов и не фото образцов. |
| Текстовый логотип | Название компании набрано шрифтом; оригинальный фирменный файл не предоставлялся. | Не заявлять, что это утверждённый знак. |
| Cormorant Garamond Regular / Italic | [Cormorant Project Authors](https://github.com/CatharsisFonts/Cormorant). Исходные TTF из каталога Google Fonts; WOFF получены `fonttools pyftsubset` с сохранением латиницы, кириллицы и символов интерфейса. | SIL OFL 1.1; распространять вместе с `art/type/Cormorant-OFL.txt`. |
| Manrope Regular / Bold | [Manrope Project Authors](https://github.com/googlefonts/manrope). Исходные TTF из каталога Google Fonts; WOFF получены `fonttools pyftsubset` с сохранением латиницы, кириллицы и символов интерфейса. | SIL OFL 1.1; распространять вместе с `art/type/Manrope-OFL.txt`. Сохранены оригинальное OFL (© 2018) и авторство в метаданных исходного шрифта 4.505 (© 2019). |
| Пример плана для тестовой формы | Авторская учебная схема, `fixtures/primer-plana.png`, встроена сборщиком из `src/lead/index.ts`. Не содержит материалов реального заказчика. | Только фикстура. SHA-256: `0e6edf599aeaef6232615575826bcba78317f00c2b1b5524485ecf04ed9f57f7`. |
| Библиотека 3D | [three.js](https://github.com/mrdoob/three.js), 0.180.0. Проект не является автором библиотеки. | MIT, действующая для этой версии атрибуция ниже. |

### Внешние материалы, не входящие в сайт

[Фото компании в 2ГИС](https://2gis.ru/irkutsk/gallery/firm/70000001044959993), в том числе [образец салона](https://2gis.ru/irkutsk/gallery/firm/70000001044959993/photoId/30258560254629370) и [отдельный кадр из исходного задания](https://2gis.ru/irkutsk/gallery/firm/70000001044959993/photoId/30258560315091028), принадлежат соответствующим правообладателям. Лицензия на повторную публикацию не подтверждена. Используются ссылки, не изображения; авторство снимков не устанавливалось. [Отзывы](https://2gis.ru/irkutsk/firm/70000001044959993/tab/reviews) доступны на первоисточнике, без имён и фотографий клиентов; краткие пересказы с отсылкой к первоисточнику. Изображения Avada, Bcube, LIXIL, Poliform, Boffi и INSON не включались. У исходного проекта mupf-dev/kitchen-planner-3d указана AGPL-3.0; его исходники, модели и текстуры не использованы.

### Как поставить настоящие работы

Сначала правообладатель согласует конкретный оригинал, где он будет опубликован (включая публичный GitHub, если требуется), подпись и обработку. Отдельно проверить разрешение на видимые лица, адреса и интерьеры клиентов. **Если согласован только закрытый показ, в публичный Git не коммитить.** Сохранить разрешение вне общего репозитория. Подготовить WebP для двух размеров без EXIF/GPS, добавить доступное описание, обновить карточку в `src/site/index.ts` и этот перечень: файл, ссылка на источник, автор/правообладатель, разрешённое использование, срок. С отличающейся планировкой не выдавать фотографию за цветовой вариант прежнего кадра.

### Контрольные суммы ассетов

Относительно корня статической сборки, SHA-256:

```text
60700d351cac4650c51f3f9db318d2a420f8b45052dba2715eb5fec41f0f6956  art/type/Cormorant-OFL.txt
ffb40675b9133f7f8a3790808e2b54e27f7e8da5eb420486bda58d8865fcd7a4  art/type/CormorantGaramond_400Regular.woff
9ffb58554ea5d6f6af389df2c39368f5a6aa3a895ce7b30f7ff6eedfc8629105  art/type/CormorantGaramond_400Regular_Italic.woff
58172e0c0fac2cda8a37b348164bb55e44b0e69051e557e92b1d3f6910141f7b  art/type/Manrope-OFL.txt
114c471b1e896f0c9d52ed83e0a6064743be14677c0d6262e54d3dd98cbf8314  art/type/Manrope_400Regular.woff
303f23b58a2fd550eb62ac2fd70aa799df1f580f0fd61611d1d4597c0d4e2226  art/type/Manrope_700Bold.woff
```

### Three.js: notice

The MIT License

Copyright © 2010-2025 three.js authors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.
