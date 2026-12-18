# Serving Foxes Backend

Express + TypeScript + PostgreSQL + Joi. One controller file = one API.

## Run

```bash
npm install
cp .env.example .env   # fill in the real values
npm run dev            # http://localhost:3000/api/v1
```

## Folders

```
src/
├── config/database.ts        database connection + queryAsUser / queryAsService / queryAsAnon
├── common/
│   ├── response.ts           sendResponse(): every API answers through this
│   ├── error.ts              AppError + handleError(): used in every catch block
│   ├── helpers.ts            shared functions (find user, roles, login token)
│   └── constants.ts          status codes, messages, roles
├── middleware/
│   ├── auth.ts               auth, authAllowPending, allowRoles("admin")
│   ├── validation.ts         validate(schema) with Joi
│   └── errorHandler.ts       unknown routes + broken JSON
├── routes/index.ts           one line per module
├── modules/<module>/
│   ├── controllers/          createX.ts, getAllX.ts, getXById.ts, updateX.ts, deleteX.ts
│   ├── <module>.routes.ts
│   └── <module>.validation.ts
├── app.ts
└── server.ts
```

## Every response

```json
{ "success": true, "statusCode": 200, "message": "Signed in", "data": { } }
{ "success": false, "statusCode": 401, "message": "Invalid email or password", "data": null }
```

For validation errors, `data` lists every wrong field.

## A controller

```ts
export const getUserById = async (req: Request, res: Response) => {
  try {
    const result = await queryAsUser(req.user!.id, (client) =>
      client.query("select id, full_name, email from profiles where id = $1", [req.params.id]),
    );
    if (!result.rows[0]) throw new AppError(404, "User not found");

    return sendResponse(res, {
      success: true,
      statusCode: 200,
      message: "User fetched successfully",
      data: result.rows[0],
    });
  } catch (error) {
    return handleError(res, error);
  }
};
```

Use `queryAsUser` for normal APIs, so the database only shows what that user is allowed to see.
Always pass values as `$1, $2` parameters, never by joining strings.

## APIs so far

| Method | Path | Login |
| --- | --- | --- |
| GET | /api/v1/health | no |
| GET | /api/v1/health/as-user/:userId | no (development only) |
| POST | /api/v1/auth/login | no |
| GET | /api/v1/auth/me | yes (pending users too) |
| POST | /api/v1/auth/change-password | yes |
