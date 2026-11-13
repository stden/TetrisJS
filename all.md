# Tetris на JavaScript

```
npm install
npm WARN deprecated glob@8.1.0: Glob versions prior to v9 are no longer supported
npm WARN deprecated abab@2.0.6: Use your platform's native atob() and btoa() methods instead
npm WARN deprecated domexception@2.0.1: Use your platform's native DOMException instead
npm WARN deprecated w3c-hr-time@1.0.2: Use your platform's native performance.now() and performance.timeOrigin.
npm WARN deprecated inflight@1.0.6: This module is not supported, and leaks memory. Do not use it. Check out lru-cache if you want a good and tested way to coalesce async requests by a key value, which is much more comprehensive and powerful.
npm WARN deprecated npmlog@5.0.1: This package is no longer supported.
npm WARN deprecated rimraf@3.0.2: Rimraf versions prior to v4 are no longer supported
npm WARN deprecated glob@7.2.3: Glob versions prior to v9 are no longer supported
npm WARN deprecated gauge@3.0.2: This package is no longer supported.
npm WARN deprecated are-we-there-yet@2.0.0: This package is no longer supported.
```



**game.js**

```js
const tetrominos = { // Матрицы тетрамино
    'I': [[1, 1, 1, 1]],
    'J': [[1, 0, 0], [1, 1, 1]],
    'L': [[0, 0, 1], [1, 1, 1]],
    'O': [[1, 1], [1, 1]],
    'S': [[0, 1, 1], [1, 1, 0]],
    'T': [[0, 1, 0], [1, 1, 1]],
    'Z': [[1, 1, 0], [0, 1, 1]]
};

// Цвета для каждого типа тетрамино
const colors = ['cyan', 'blue', 'orange', 'yellow', 'green', 'purple', 'red'];

class Tetris {
    constructor(context, scoreElement, canvas) {
        this.context = context; // Контекст рисования на канвасе
        this.scoreElement = scoreElement; // Элемент для отображения счета
        this.canvas = canvas; // Канвас для игры
        this.grid = 30; // Размер клетки сетки
        this.board = []; // Игровое поле
        this.tetrominoSequence = []; // Последовательность тетрамино
        this.currentTetromino = this.getNextTetromino(); // Текущий тетрамино
        this.score = 0; // Начальный счет
        this.gameOver = false; // Флаг окончания игры
        this.createBoard(); // Создание игрового поля
        this.lastTime = 0; // Время последнего обновления
        this.dropCounter = 0; // Счетчик для падения тетрамино
        this.dropInterval = 250; // Интервал падения тетрамино (в миллисекундах)
        this.initControls(); // Инициализация управления
    }

    initControls() {
        // Добавление обработчиков событий для управления
        document.addEventListener('keydown', event => {
            if (this.gameOver) return; // Не обрабатывать события, если игра окончена
            switch (event.key) {
                case 'ArrowLeft':
                    event.preventDefault();
                    this.playerMove(-1); // Движение влево
                    break;
                case 'ArrowRight':
                    event.preventDefault();
                    this.playerMove(1); // Движение вправо
                    break;
                case 'ArrowDown':
                    event.preventDefault();
                    this.playerDrop(); // Ускоренное падение
                    break;
                case 'ArrowUp':
                    event.preventDefault();
                    this.playerRotate(); // Поворот тетрамино
                    break;
            }
        });
    }

    createBoard() {
        // Создание пустого игрового поля
        this.board = [];
        for (let row = 0; row < 20; row++) {
            this.board.push(new Array(10).fill(0)); // Заполнение поля нулями
        }
    }

    getNextTetromino() {
        // Получение следующего тетрамино из последовательности
        if (this.tetrominoSequence.length === 0) {
            this.tetrominoSequence.push(...'IJLOSTZ'.split('').sort(() => Math.random() - 0.5)); // Перемешивание последовательности тетрамино
        }
        const name = this.tetrominoSequence.pop(); // Взятие последнего элемента из последовательности
        const matrix = tetrominos[name]; // Получение матрицы для выбранного тетрамино
        return {
            name: name, matrix: matrix, color: colors['IJLOSTZ'.indexOf(name)], // Установка цвета тетрамино
            row: 0, col: Math.floor((10 - matrix[0].length) / 2) // Установка начальной позиции тетрамино
        };
    }

    drawMatrix(matrix, offset) {
        // Рисование матрицы тетрамино
        matrix.forEach((row, y) => {
            row.forEach((value, x) => {
                if (value) {
                    this.context.fillStyle = this.currentTetromino.color;
                    this.context.fillRect((offset.col + x) * this.grid, (offset.row + y) * this.grid, this.grid - 1, this.grid - 1); // Рисование квадратика тетрамино
                }
            });
        });
    }

    drawBoard() {
        // Рисование игрового поля
        this.board.forEach((row, y) => {
            row.forEach((value, x) => {
                if (value) {
                    this.context.fillStyle = value;
                    this.context.fillRect(x * this.grid, y * this.grid, this.grid - 1, this.grid - 1); // Рисование квадратика на поле
                }
            });
        });
    }

    merge(board, tetromino) {
        // Объединение тетрамино с игровым полем
        tetromino.matrix.forEach((row, y) => {
            row.forEach((value, x) => {
                if (value) {
                    board[tetromino.row + y][tetromino.col + x] = tetromino.color; // Установка цвета на доске
                }
            });
        });
    }

    collide(board, tetromino) {
        // Проверка на столкновение тетрамино с доской
        for (let y = 0; y < tetromino.matrix.length; y++) {
            for (let x = 0; x < tetromino.matrix[y].length; x++) {
                if (tetromino.matrix[y][x] && (board[tetromino.row + y] && board[tetromino.row + y][tetromino.col + x]) !== 0) {
                    return true; // Возвращаем true при столкновении
                }
            }
        }
        return false; // Возвращаем false, если столкновений нет
    }

    rotate(matrix) {
        // Поворот матрицы тетрамино: Транспонируем и переворачиваем строки, возвращаем новую матрицу
        return matrix[0].map((_, i) => matrix.map(row => row[i]).reverse());
    }

    removeFullLines() {
        // Удаление полных линий
        let lines = 0;
        this.board = this.board.filter(row => {
            if (row.every(value => value !== 0)) {
                lines++;
                return false; // Удаляем полные линии
            }
            return true;
        });
        while (this.board.length < 20) {
            this.board.unshift(new Array(10).fill(0)); // Добавление новых пустых строк сверху
        }
        this.score += lines * 100; // Обновление счета
        this.scoreElement.innerText = `Score: ${this.score}`; // Отображение нового счета
    }

    playerMove(deltaCol) {
        // Движение тетрамино влево или вправо
        const col = this.currentTetromino.col + deltaCol;
        if (!this.collide(this.board, {...this.currentTetromino, col})) {
            this.currentTetromino.col = col; // Обновление позиции тетрамино
        }
    }

    playerDrop() {
        // Падение тетрамино вниз
        const row = this.currentTetromino.row + 1;
        if (!this.collide(this.board, {...this.currentTetromino, row})) {
            this.currentTetromino.row = row; // Обновление позиции тетрамино
        } else {
            this.merge(this.board, this.currentTetromino); // Объединение тетрамино с полем
            this.removeFullLines(); // Удаление полных линий
            this.currentTetromino = this.getNextTetromino(); // Получение нового тетрамино
            if (this.collide(this.board, this.currentTetromino)) {
                this.gameOver = true; // Окончание игры при столкновении нового тетрамино
                this.displayGameOver();
            }
        }
    }

    playerRotate() {
        // Поворот тетрамино
        const matrix = this.rotate(this.currentTetromino.matrix); // Поворот матрицы
        if (!this.collide(this.board, {...this.currentTetromino, matrix})) {
            this.currentTetromino.matrix = matrix; // Обновление матрицы тетрамино
        }
    }

    displayGameOver() {
        // Отображение сообщения об окончании игры
        this.context.fillStyle = 'rgba(200, 0, 0, 0.75)';
        this.context.fillRect(0, this.canvas.height / 2 - 30, this.canvas.width, 60);
        this.context.fillStyle = 'white';
        this.context.font = '36px Arial';
        this.context.textAlign = 'center';
        this.context.fillText('Game Over', this.canvas.width / 2, this.canvas.height / 2 + 10);
    }

    update(time = 0) {
        // Обновление игрового состояния
        const deltaTime = time - this.lastTime;
        this.lastTime = time;

        this.dropCounter += deltaTime;
        if (this.dropCounter > this.dropInterval) {
            this.playerDrop();
            this.dropCounter = 0;
        }

        if (!this.gameOver) {
            this.context.clearRect(0, 0, this.canvas.width, this.canvas.height);
            this.drawMatrix(this.currentTetromino.matrix, this.currentTetromino);
            this.drawBoard();
            requestAnimationFrame(this.update.bind(this)); // Рекурсивный вызов для обновления кадра
        }
    }
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = Tetris; // Экспорт класса для тестирования
}

if (typeof document !== 'undefined') {
    const canvas = document.getElementById('board');
    const context = canvas.getContext('2d');
    const scoreElement = document.getElementById('score');
    const game = new Tetris(context, scoreElement, canvas);
    game.update(); // Запуск игры
}


```

**index.html**

```html
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta content="width=device-width, initial-scale=1.0" name="viewport">
    <title>Tetris Game</title>
    <link href="styles.css" rel="stylesheet"> <!-- Подключение файла стилей -->
</head>
<body>
<div id="game">
    <canvas height="600" id="board" width="300"></canvas> <!-- Канвас для игры -->
    <div id="score">Score: 0</div> <!-- Элемент для отображения счета -->
</div>
<script src="game.js"></script>  <!-- Подключение скрипта игры -->
</body>
</html>

```

**package.json**

```json
{
  "name": "tetris-game",
  "version": "1.0.0",
  "description": "Tetris game implemented in JavaScript",
  "main": "game.js",
  "scripts": {
    "test": "mocha --require @babel/register 'tests/**/*.js'"
  },
  "devDependencies": {
    "@babel/core": "^7.21.0",
    "@babel/preset-env": "^7.21.0",
    "@babel/register": "^7.21.0",
    "canvas": "^2.11.2",
    "chai": "^4.3.7",
    "jsdom": "^22.1.0",
    "mocha": "^10.4.0",
    "lru-cache": "^7.7.0"
  },
  "babel": {
    "presets": [
      "@babel/preset-env"
    ]
  },
  "keywords": [],
  "author": "Denis Stepulenok",
  "license": "ISC"
}

```

**styles.css**

```css
body {
    display: flex;
    justify-content: center;
    align-items: center;
    height: 100vh;
    background-color: #000;
    color: #fff;
    font-family: Arial, sans-serif;
}

#game {
    display: flex;
    flex-direction: column;
    align-items: center;
}

#board {
    background-color: #111;
    border: 2px solid #333;
}

#score {
    margin-top: 20px;
    font-size: 24px;
}

```

**tests.js**

```js
const {expect} = require('chai');
const {JSDOM} = require('jsdom');
const {createCanvas} = require('canvas');
const Tetris = require('../game.js'); // Импорт класса Tetris

// Инициализация JSDOM и создание виртуальной DOM среды
const dom = new JSDOM(`
<!DOCTYPE html>
<html>
<body>
    <canvas id="board"></canvas>
    <div id="score"></div>
</body>
</html>
`, {runScripts: 'outside-only'});

// Установка глобальных переменных window и document
global.window = dom.window;
global.document = dom.window.document;
global.HTMLCanvasElement = dom.window.HTMLCanvasElement;

// Переопределение метода getContext для HTMLCanvasElement
global.HTMLCanvasElement.prototype.getContext = function (type) {
    if (type === '2d') {
        return createCanvas(this.width, this.height).getContext('2d'); // Возвращение контекста рисования для canvas
    }
    return null;
};

describe('Tetris Game', function () {
    let game;
    let context;
    let scoreElement;

    beforeEach(function () {
        // Подготовка контекста и элементов для тестирования
        const canvas = document.getElementById('board');
        context = canvas.getContext('2d');
        scoreElement = document.getElementById('score');
        game = new Tetris(context, scoreElement, canvas);
    });

    it('should create a new board', function () {
        game.createBoard();
        expect(game.board).to.have.lengthOf(20); // Проверка длины доски
        game.board.forEach(row => expect(row).to.have.lengthOf(10)); // Проверка длины строк
    });

    it('should generate a new tetromino', function () {
        const tetromino = game.getNextTetromino();
        expect(tetromino).to.be.an('object');
        expect(tetromino.matrix).to.be.an('array');
        expect(tetromino.row).to.equal(0); // Проверка начальной строки
    });

    it('should rotate a matrix', function () {
        const matrix = [[1, 0, 0], [1, 1, 1]];
        const rotated = game.rotate(matrix);
        expect(rotated).to.deep.equal([[1, 1], [1, 0], [1, 0]]); // Проверка поворота матрицы
    });

    it('should detect collision', function () {
        const collidingTetromino = {
            matrix: [[1]], row: 19, col: 0
        };
        game.board[19][0] = 1;
        expect(game.collide(game.board, collidingTetromino)).to.be.true; // Проверка столкновения
    });

    it('should remove full lines', function () {
        game.createBoard();
        game.board[19] = new Array(10).fill(1);
        game.removeFullLines();
        expect(game.board[19]).to.deep.equal(new Array(10).fill(0)); // Проверка удаления полной линии
        expect(game.score).to.equal(100); // Проверка обновления счета
    });

    it('should move the tetromino left', function () {
        game.currentTetromino.col = 5;
        game.playerMove(-1);
        expect(game.currentTetromino.col).to.equal(4); // Проверка движения влево
    });

    it('should not move the tetromino left into a wall', function () {
        game.currentTetromino.col = 0;
        game.playerMove(-1);
        expect(game.currentTetromino.col).to.equal(0); // Проверка остановки у стены
    });

    it('should drop the tetromino', function () {
        game.currentTetromino.row = 0;
        game.playerDrop();
        expect(game.currentTetromino.row).to.equal(1); // Проверка падения
    });

    it('should merge the tetromino into the board', function () {
        game.currentTetromino = {
            matrix: [[1]], row: 19, col: 0, color: 'red'
        };
        game.playerDrop();
        expect(game.board[19][0]).to.equal('red'); // Проверка объединения с доской
    });

    it('should game over when tetromino collides at the top', function () {
        // Размещение тетрамино в верхней части доски
        for (let i = 1; i < 9; i++) {
            game.board[0][i] = 'red';
            game.board[1][i] = 'red';
            game.board[2][i] = 'red';
        }
        game.currentTetromino = {
            matrix: [[1, 1, 1], [1, 1, 1]], row: 0, col: 0, color: 'red'
        };
        game.merge(game.board, game.currentTetromino);

        // Получение нового тетрамино и его падение
        game.currentTetromino = game.getNextTetromino();
        game.playerDrop();

        // Проверка, сработало ли окончание игры
        expect(game.gameOver).to.be.true;
    });
});


```

