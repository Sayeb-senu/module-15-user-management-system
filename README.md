# User Management REST API

A Node.js REST API assignment using **Express.js, MongoDB, Mongoose, JWT and bcrypt**. The project follows an MVC-style folder structure and supports user registration, login, JWT-protected profiles and CRUD operations.

## Project structure

```text
module-15-user-management-system/
├── config/
│   └── db.js
├── controllers/
│   └── userController.js
├── middleware/
│   ├── authMiddleware.js
│   ├── adminMiddleware.js
│   └── errorMiddleware.js
├── models/
│   └── User.js
├── routes/
│   └── userRoutes.js
├── utils/
│   └── generateToken.js
├── uploads/
├── .env.example
├── .gitignore
├── package.json
└── server.js
```

## Requirements

- Node.js 18 or later
- npm
- MongoDB Community Server or MongoDB Atlas
- Postman

## Installation

Clone the repository:

```bash
git clone https://github.com/Sayeb-senu/module-15-user-management-system.git
cd module-15-user-management-system
npm install
```

Create a `.env` file in the root directory using `.env.example` as a template:

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/user_management_system
JWT_SECRET=replace_with_a_long_random_secret
JWT_EXPIRES_IN=1d
CLIENT_URL=http://localhost:3000
```

For MongoDB Atlas, put your Atlas connection string in `MONGODB_URI`. Keep `.env` private and never commit it.

Start the server:

```bash
npm run dev
```

The API will run at `http://localhost:5000`. The root endpoint `GET /` checks whether the server is running.

## Assignment API endpoints

All request bodies use JSON and should include `Content-Type: application/json`.

| Method | Endpoint | Description | Authentication |
|---|---|---|---|
| POST | `/api/register` | Register a new user | Not required |
| POST | `/api/login` | Verify credentials and return a JWT | Not required |
| GET | `/api/profile` | Get the logged-in user's information | Bearer token |
| GET | `/api/users` | Get all users | Not required |
| GET | `/api/users/:id` | Get a user by MongoDB ID | Not required |
| PUT | `/api/users/:id` | Update a user's name | Not required |
| DELETE | `/api/users/:id` | Delete a user | Not required |

### 1. Register a user

**POST** `http://localhost:5000/api/register`

Body (raw JSON):

```json
{
  "name": "Alex Morgan",
  "email": "alex@example.com",
  "password": "secret123"
}
```

The password must be at least 8 characters. It is hashed using bcrypt before it is stored. A successful registration returns HTTP 201.

### 2. Login

**POST** `http://localhost:5000/api/login`

```json
{
  "email": "alex@example.com",
  "password": "secret123"
}
```

A successful login returns a JWT in `data.token`. Copy this token to test the protected profile endpoint.

### 3. Get the logged-in user's profile

**GET** `http://localhost:5000/api/profile`

In Postman, select **Authorization → Bearer Token** and paste the token from the login response. Requests without a valid token receive HTTP 401.

### 4. Get all users

**GET** `http://localhost:5000/api/users`

Returns user information without password hashes.

### 5. Get one user

**GET** `http://localhost:5000/api/users/USER_ID`

Replace `USER_ID` with the MongoDB `_id` returned after registration or from the users list.

### 6. Update a user's name

**PUT** `http://localhost:5000/api/users/USER_ID`

Body:

```json
{
  "name": "Alex Updated"
}
```

### 7. Delete a user

**DELETE** `http://localhost:5000/api/users/USER_ID`

Replace `USER_ID` with the user's MongoDB ID.

## Testing with Postman

1. Start MongoDB and run `npm run dev`.
2. Register a user with `POST /api/register`.
3. Log in with `POST /api/login` and copy `data.token`.
4. Call `GET /api/profile` using the token as a Bearer Token.
5. Call `GET /api/users` and copy a user's `_id`.
6. Test the single-user GET, PUT update and DELETE endpoints.

Common status codes: **200** successful request, **201** resource created, **400** invalid input, **401** missing/invalid token, **404** user not found, **409** duplicate email, and **500** server error.

## Security and implementation notes

- Mongoose defines and validates the User schema.
- bcrypt hashes passwords before database storage; API responses never include password hashes.
- JWT authentication uses the `Authorization: Bearer <token>` header.
- JWT secret and database URI are stored in environment variables.
- The original extended user-management routes are also retained under `/api/users` (for example, `/api/users/create-user`, `/api/users/logout`, and admin tools).
- For a production application, protect administrative CRUD routes with authorization and ownership checks, add rate limiting to public endpoints, use HTTPS, and configure a specific CORS origin.

## Part 1 — Theory questions (short answers)

### Express.js & APIs

**1. What is an API?**

An API (Application Programming Interface) is a way for different software applications to communicate. One application sends a request, and another application processes it and returns a response. For example, a mobile app can use an API to get user information from a server.

**2. What is Routing in Express.js?**

Routing is the process of deciding how the server responds to a request based on its URL and HTTP method. In Express, a route connects an endpoint such as `/api/users` with a controller function that handles the request.

**3. What is the difference between GET and POST requests?**

GET is mainly used to retrieve data from a server. POST sends data to the server, commonly to create a new resource. In this project, GET displays users while POST registers a new user.

### MongoDB & Mongoose

**4. What is MongoDB?**

MongoDB is a NoSQL database that stores data as flexible, JSON-like documents. Documents are grouped into collections rather than traditional relational tables.

**5. What is Mongoose?**

Mongoose is an Object Data Modeling (ODM) library for MongoDB and Node.js. It provides schemas, models, validation and convenient methods for database operations.

**6. Why do we use Mongoose in a Node.js application?**

Mongoose helps organize database code. It allows developers to define document structures, validate data and perform operations such as creating, finding, updating and deleting records more easily.

### JWT Authentication

**7. What is JWT?**

JWT (JSON Web Token) is a compact token format that carries signed information between a client and a server. The server verifies its signature to confirm that the token is valid and has not been changed.

**8. Why is JWT used in web applications?**

JWT is commonly used for authentication. After a user logs in successfully, the server issues a token. The client sends that token with later requests so the server can identify the user without asking for the password again.

**9. What is a Protected Route?**

A protected route is an API endpoint that checks authentication before allowing access. In this project, `GET /api/profile` requires a valid JWT in the Authorization header.

