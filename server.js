const http = require('http');
const fs = require('fs');

let students = [];

// 👉 Load data from file (if exists)
if (fs.existsSync('students.json')) {
    students = JSON.parse(fs.readFileSync('students.json'));
}

// 👉 Helper: send response
const sendResponse = (res, status, data) => {
    res.writeHead(status, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(data));
};

// 👉 Helper: get request body
const getRequestBody = (req) => {
    return new Promise((resolve, reject) => {
        let body = '';

        req.on('data', chunk => body += chunk);

        req.on('end', () => {
            if (!body) return resolve({});
            try {
                resolve(JSON.parse(body));
            } catch {
                reject("Invalid JSON");
            }
        });
    });
};

// 👉 Server
const server = http.createServer(async (req, res) => {

    const url = req.url;
    const method = req.method;

    // ================= POST =================
    if (url === '/students' && method === 'POST') {
        try {
            const body = await getRequestBody(req);

            const student = {
                id: Date.now().toString(),
                ...body,
                createdAt: new Date(),
                updatedAt: new Date()
            };

            students.push(student);

            // 👉 Save to file
            fs.writeFileSync('students.json', JSON.stringify(students, null, 2));

            return sendResponse(res, 201, {
                success: true,
                data: student
            });

        } catch {
            return sendResponse(res, 400, {
                success: false,
                message: "Invalid JSON"
            });
        }
    }

    // ================= GET ALL + PAGINATION + FILTER =================
    else if (url.startsWith('/students') && method === 'GET') {

        const urlObj = new URL(req.url, `http://${req.headers.host}`);

        const page = parseInt(urlObj.searchParams.get('page')) || 1;
        const limit = parseInt(urlObj.searchParams.get('limit')) || students.length;
        const year = urlObj.searchParams.get('year');

        let data = students;

        // 👉 Filtering
        if (year) {
            data = students.filter(s => s.year == year);
        }

        // 👉 Pagination
        const start = (page - 1) * limit;
        const end = start + limit;

        const result = data.slice(start, end);

        return sendResponse(res, 200, {
            success: true,
            page,
            limit,
            total: data.length,
            data: result
        });
    }

    // ================= GET BY ID =================
    else if (url.startsWith('/students/') && method === 'GET') {

        const id = url.split('/')[2];

        const student = students.find(s => s.id === id);

        if (!student) {
            return sendResponse(res, 404, {
                success: false,
                message: "Student not found"
            });
        }

        return sendResponse(res, 200, {
            success: true,
            data: student
        });
    }

    // ================= PUT =================
    else if (url.startsWith('/students/') && method === 'PUT') {
        try {
            const id = url.split('/')[2];
            const body = await getRequestBody(req);

            const index = students.findIndex(s => s.id === id);

            if (index === -1) {
                return sendResponse(res, 404, {
                    success: false,
                    message: "Student not found"
                });
            }

            students[index] = {
                id,
                ...body,
                createdAt: students[index].createdAt,
                updatedAt: new Date()
            };

            // 👉 Save to file
            fs.writeFileSync('students.json', JSON.stringify(students, null, 2));

            return sendResponse(res, 200, {
                success: true,
                data: students[index]
            });

        } catch {
            return sendResponse(res, 400, {
                success: false,
                message: "Invalid JSON"
            });
        }
    }

    // ================= DELETE =================
    else if (url.startsWith('/students/') && method === 'DELETE') {

        const id = url.split('/')[2];

        const index = students.findIndex(s => s.id === id);

        if (index === -1) {
            return sendResponse(res, 404, {
                success: false,
                message: "Student not found"
            });
        }

        students.splice(index, 1);

        // 👉 Save to file
        fs.writeFileSync('students.json', JSON.stringify(students, null, 2));

        return sendResponse(res, 200, {
            success: true,
            message: "Student deleted"
        });
    }

    // ================= 404 =================
    else {
        return sendResponse(res, 404, {
            success: false,
            message: "Route not found"
        });
    }

});

server.listen(3000, () => {
    console.log("Server running on http://localhost:3000");
});