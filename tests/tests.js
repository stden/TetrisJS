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

