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

