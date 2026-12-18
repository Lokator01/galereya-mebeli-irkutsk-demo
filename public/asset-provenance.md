# Происхождение изображений и материалов

Демонстрационная концепция для «Галереи Мебели», Иркутск. Не официальный сайт. **Эскизы и 3D-визуализации не являются фотографиями салона, товара в наличии или выполненного заказа. Фотографии собраны отдельно, в галерее салона.**

| Ресурс в проекте | Источник / способ создания | Как подписывать / условия |
|---|---|---|
| Эскиз кухни на первом экране | Оригинальный рисунок, построенный из геометрических фигур в `src/site/index.ts`. Не фотография салона. | Подписывать как эскиз. |
| Интерьер и поверхности конфигуратора | Собственная параметрическая мебель и элементы комнаты из `src/scene/`; древесина, камень и другие поверхности генерируются локально в `surfaces.ts`. Не импортировались готовые кухни/модели референсов. | «3D-концепт»; не рабочий чертёж для производства. |
| Фронтальные рисунки, фактурные образцы и разрезы в `docs/concepts.html` | Созданные для сравнения SVG-полигоны / CSS; световые грани рассчитаны в самом документе. | Эскизы интерфейса; не вырезки из сайтов и не фото образцов. |
| Текстовый логотип | Название компании набрано шрифтом; оригинальный фирменный файл не предоставлялся. | Не заявлять, что это утверждённый знак. |
| Cormorant Garamond Regular / Italic | [Cormorant Project Authors](https://github.com/CatharsisFonts/Cormorant). Исходные TTF из каталога Google Fonts; WOFF получены `fonttools pyftsubset` с сохранением латиницы, кириллицы и символов интерфейса. | SIL OFL 1.1; распространять вместе с `art/type/Cormorant-OFL.txt`. |
| Manrope Regular / Bold | [Manrope Project Authors](https://github.com/googlefonts/manrope). Исходные TTF из каталога Google Fonts; WOFF получены `fonttools pyftsubset` с сохранением латиницы, кириллицы и символов интерфейса. | SIL OFL 1.1; распространять вместе с `art/type/Manrope-OFL.txt`. Сохранены оригинальное OFL (© 2018) и авторство в метаданных исходного шрифта 4.505 (© 2019). |
| Пример плана для тестовой формы | Авторская учебная схема, `fixtures/primer-plana.png`, встроена сборщиком из `src/lead/index.ts`. Не содержит материалов реального заказчика. | Только фикстура. SHA-256: `0e6edf599aeaef6232615575826bcba78317f00c2b1b5524485ecf04ed9f57f7`. |
| Библиотека 3D | [three.js](https://github.com/mrdoob/three.js), 0.180.0. Проект не является автором библиотеки. | MIT, действующая для этой версии атрибуция ниже. |

### Фотографии выставочного зала

В эту демоверсию добавлены только снимки с отметкой «Фотография от владельца» из карточки «Галереи Мебели» в ТЦ «Адмирал» (Иркутск, ул. Сурнова, 29/1). Показ этих 16 кадров именно в этой демоверсии согласован с её заказчиком. Это не лицензия 2ГИС и не разрешение на распространение за пределами этой демоверсии. На копиях WebP сохранён водяной знак; EXIF и GPS удалены. Подпись и ссылка на оригинал доступны при открытии каждого фото.

[Полный список исходных кадров и файлов галереи](https://github.com/Lokator01/galereya-mebeli-irkutsk-demo/blob/main/src/site/approved/README.md).

| Кадр | Первоисточник |
|---|---|
| Кухня с образцами фасадов | [2ГИС, фото 30258560254629370](https://2gis.ru/irkutsk/gallery/firm/70000001044959993/photoId/30258560254629370) |
| Угловая кухня в выставочном зале | [2ГИС, фото 30258560315091028](https://2gis.ru/irkutsk/gallery/firm/70000001044959993/photoId/30258560315091028) |
| Кровать с мягким изголовьем | [2ГИС, фото 30258560217686702](https://2gis.ru/irkutsk/gallery/firm/70000001044959993/photoId/30258560217686702) |
| Мебель для прихожей | [2ГИС, фото 30258560217688661](https://2gis.ru/irkutsk/gallery/firm/70000001044959993/photoId/30258560217688661) |
| Распашные шкафы | [2ГИС, фото 30258560254629383](https://2gis.ru/irkutsk/gallery/firm/70000001044959993/photoId/30258560254629383) |
| Белая кровать с матрасом | [2ГИС, фото 30258560217686704](https://2gis.ru/irkutsk/gallery/firm/70000001044959993/photoId/30258560217686704) |
| Прямая кухня с зелёными фасадами | [2ГИС, фото 30258560217688660](https://2gis.ru/irkutsk/gallery/firm/70000001044959993/photoId/30258560217688660) |
| Светлая кухня с витринами | [2ГИС, фото 30258560254629339](https://2gis.ru/irkutsk/gallery/firm/70000001044959993/photoId/30258560254629339) |
| Комод и низкая тумба | [2ГИС, фото 30258560217688663](https://2gis.ru/irkutsk/gallery/firm/70000001044959993/photoId/30258560217688663) |
| Кровать с образцами обивки | [2ГИС, фото 30258560217688664](https://2gis.ru/irkutsk/gallery/firm/70000001044959993/photoId/30258560217688664) |
| Открытая прихожая с зеркалом | [2ГИС, фото 30258560217686700](https://2gis.ru/irkutsk/gallery/firm/70000001044959993/photoId/30258560217686700) |
| Бежевая кровать на ножках | [2ГИС, фото 30258560217688669](https://2gis.ru/irkutsk/gallery/firm/70000001044959993/photoId/30258560217688669) |
| Спальный гарнитур с тумбой и комодом | [2ГИС, фото 30258560217688670](https://2gis.ru/irkutsk/gallery/firm/70000001044959993/photoId/30258560217688670) |
| Кровать тёмного древесного оттенка | [2ГИС, фото 30258560217686705](https://2gis.ru/irkutsk/gallery/firm/70000001044959993/photoId/30258560217686705) |
| Шкафы с отделкой под бетон | [2ГИС, фото 30258560217688668](https://2gis.ru/irkutsk/gallery/firm/70000001044959993/photoId/30258560217688668) |
| Кровать с зелёным изголовьем | [2ГИС, фото 30258560254629406](https://2gis.ru/irkutsk/gallery/firm/70000001044959993/photoId/30258560254629406) |

### Прочие внешние материалы

[Отзывы](https://2gis.ru/irkutsk/firm/70000001044959993/tab/reviews) доступны на первоисточнике, без имён и фотографий клиентов; краткие пересказы с отсылкой к первоисточнику. Изображения Avada, Bcube, LIXIL, Poliform, Boffi и INSON не включались. У исходного проекта mupf-dev/kitchen-planner-3d указана AGPL-3.0; его исходники, модели и текстуры не использованы.

### Как поставить настоящие работы

Сначала правообладатель согласует конкретный оригинал, где он будет опубликован (включая публичный GitHub, если требуется), подпись и обработку. Отдельно проверить разрешение на видимые лица, адреса и интерьеры клиентов. **Если согласован только закрытый показ, в публичный Git не коммитить.** Сохранить разрешение вне общего репозитория. Подготовить WebP для двух размеров без EXIF/GPS, добавить доступное описание, обновить карточку в `src/site/index.ts` и этот перечень: файл, ссылка на источник, автор/правообладатель, разрешённое использование, срок. С отличающейся планировкой не выдавать фотографию за цветовой вариант прежнего кадра.

### Контрольные суммы шрифтов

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
