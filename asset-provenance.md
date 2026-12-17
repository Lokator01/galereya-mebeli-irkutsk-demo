# Происхождение изображений и материалов

Демонстрационная концепция для «Галереи Мебели», Иркутск. Не официальный сайт. **Визуализации не являются фотографиями салона, товара в наличии или выполненного заказа.**

| Ресурс в проекте | Источник / способ создания | Как подписывать / условия |
|---|---|---|
| `art/atelier-{graphite,linen,olive}.webp` и мобильные `*-small.webp` | Новая предметная сцена, созданная для этого проекта. Геометрия и материалы описаны в `src/site/render-gallery.py`: Blender/Cycles, процедурное дерево и камень, собственные камера и свет. Финальные WebP для ПК и телефона готовит `src/site/finish-renders.py` из тех же рендеров (Pillow/NumPy, шумоподавление и уменьшение разрешения). | «Концепт кухни» и название демонстрационной отделки. Не свидетельство наличия или визуализация согласованного заказа. |
| `art/storage.svg`, `living.svg`, `bed.svg`, `kids.svg`, `straight.svg`, `corner.svg` | Собственные предметные иллюстрации для каталога, программная геометрия из `src/site/draw-catalog.py`. | Иллюстрация вида мебели, не фотография и не SKU. |
| Интерьер и поверхности конфигуратора | Собственная параметрическая мебель и элементы комнаты из `src/scene/`; древесина, камень и другие поверхности генерируются локально в `surfaces.ts`. Не импортировались готовые кухни/модели референсов. | «3D-концепт»; не рабочий чертёж для производства. |
| Фронтальные рисунки, фактурные образцы и разрезы в `docs/concepts.html` | Созданные для сравнения SVG-полигоны / CSS; световые грани рассчитаны в самом документе. | Эскизы интерфейса; не вырезки из сайтов и не фото образцов. |
| Текстовый логотип | Название компании набрано шрифтом; оригинальный фирменный файл не предоставлялся. | Не заявлять, что это утверждённый знак. |
| Cormorant Garamond Regular / Italic | [Cormorant Project Authors](https://github.com/CatharsisFonts/Cormorant). Исходные TTF из каталога Google Fonts; WOFF получены `fonttools pyftsubset` с сохранением латиницы, кириллицы и символов интерфейса. | SIL OFL 1.1; распространять вместе с `art/type/Cormorant-OFL.txt`. |
| Manrope Regular / Bold | [Manrope Project Authors](https://github.com/googlefonts/manrope). Исходные TTF из каталога Google Fonts; WOFF получены `fonttools pyftsubset` с сохранением латиницы, кириллицы и символов интерфейса. | SIL OFL 1.1; распространять вместе с `art/type/Manrope-OFL.txt`. Сохранены оригинальное OFL (© 2018) и авторство в метаданных исходного шрифта 4.505 (© 2019). |
| Пример плана для тестовой формы | Авторская учебная схема, `fixtures/primer-plana.png`, встроена сборщиком из `src/lead/index.ts`. Не содержит материалов реального заказчика. | Только фикстура. SHA-256: `0e6edf599aeaef6232615575826bcba78317f00c2b1b5524485ecf04ed9f57f7`. |
| Библиотека 3D | [three.js](https://github.com/mrdoob/three.js), 0.180.0. Проект не является автором библиотеки. | MIT, действующая для этой версии атрибуция ниже. |

### Внешние материалы, не входящие в сайт

[Фото компании в 2ГИС](https://2gis.ru/irkutsk/gallery/firm/70000001044959993), в том числе [образец салона](https://2gis.ru/irkutsk/gallery/firm/70000001044959993/photoId/30258560254629370) и [отдельный кадр из исходного задания](https://2gis.ru/irkutsk/gallery/firm/70000001044959993/photoId/30258560315091028), принадлежат соответствующим правообладателям. Лицензия на повторную публикацию не подтверждена. Используются ссылки, не изображения; авторство снимков не устанавливалось. [Отзывы](https://2gis.ru/irkutsk/firm/70000001044959993/tab/reviews) доступны на первоисточнике, без копирования клиентских фотографий, имён или текста в демо. Изображения Avada, Bcube, LIXIL, Poliform, Boffi и INSON не включались. У исходного проекта mupf-dev/kitchen-planner-3d указана AGPL-3.0; его исходники, модели и текстуры не использованы.

### Как поставить настоящие работы

Сначала правообладатель согласует конкретный оригинал, где он будет опубликован (включая публичный GitHub, если требуется), подпись и обработку. Отдельно проверить разрешение на видимые лица, адреса и интерьеры клиентов. **Если согласован только закрытый показ, в публичный Git не коммитить.** Сохранить разрешение вне общего репозитория. Подготовить WebP для двух размеров без EXIF/GPS, добавить доступное описание, обновить карточку в `src/site/index.ts` и этот перечень: файл, ссылка на источник, автор/правообладатель, разрешённое использование, срок. С отличающейся планировкой не выдавать фотографию за цветовой вариант прежнего кадра.

### Контрольные суммы ассетов

Относительно корня статической сборки, SHA-256:

```text
447806585aa23709cd94caffeb29ab54775af9e74afe30156e0c2718c4088e90  art/atelier-graphite-small.webp
3d843216d471fae66a840357e435c2cfd8f257bfff40e41e82368f950d930905  art/atelier-graphite.webp
55b69325c797450049f9a59dd88fe125d6c6666c293532cba948944613d535af  art/atelier-linen-small.webp
0ded59a63e5a553de2088da66bf24ad1a6e087cbc882d999f3e3a7761481c326  art/atelier-linen.webp
3ed7dc128e08afa311e8adecd7a020bd6049cf947f2e94a5ccaa101216fc0808  art/atelier-olive-small.webp
d7682b9c66f78568f77a4d44077928b50b89fa4c9841377828aed2bb411f379a  art/atelier-olive.webp
7e1ed4785cbec4eb297cbae3e1fb1d0049c2ddd5d7cbbf53c7692c250b067114  art/bed.svg
3c0b5f8bb39e5769254916d6a3f5f7e5afa18245cab19b89be207cc1a73919ab  art/corner.svg
acf0f245adaf80fb131d23f86aee7a55a16bd6ed779f0af7e8d891c2ea746a0c  art/kids.svg
fbc29d6ff2b5bd2f3b801fa5f2b061ac408ef283c5e71e977e8b44cf5b07e24f  art/living.svg
eabfba800cf9e9348e34dcf89109ff79bef257cfb37382f71c359af9af849279  art/storage.svg
5fa19708289f7e23f645f51c76b3c854d03d95d8953de35803f27a6d7e47778d  art/straight.svg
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
