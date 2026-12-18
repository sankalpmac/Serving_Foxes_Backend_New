import jwt from "jsonwebtoken";
import { PoolClient } from "pg";
import { queryAsService } from "../config/database.js";
import { ROLE_PRIORITY, Role } from "./constants.js";

// The signed-in user. The auth middleware puts this on req.user.
export interface LoggedInUser {
  id: string;
  email: string;
  fullName: string | null;
  status: string;
  role: Role;
  roles: Role[];
  bannedUntil: Date | null;
  deletedAt: Date | null;
}

// Loads one user with their roles. Used by login and by the auth middleware.
export const findUserById = async (
  userId: string,
): Promise<LoggedInUser | null> => {
  const result = await queryAsService((client) =>
    client.query(
      `select p.id, p.email, p.full_name as "fullName", p.status,
              u.banned_until as "bannedUntil", u.deleted_at as "deletedAt",
              coalesce(array_agg(r.role::text) filter (where r.role is not null), '{}') as roles
       from public.profiles p
       join auth.users u on u.id = p.id
       left join public.user_roles r on r.user_id = p.id
       where p.id = $1
       group by p.id, u.id`,
      [userId],
    ),
  );
  const row = result.rows[0];
  if (!row) return null;
  return { ...row, role: getMainRole(row.roles) };
};

// The highest role a user has. Users with no role count as member.
export const getMainRole = (roles: Role[]): Role => {
  return ROLE_PRIORITY.find((role) => roles.includes(role)) ?? "member";
};

// True while a ban is still active.
export const isBanned = (bannedUntil: Date | null): boolean => {
  return bannedUntil !== null && new Date(bannedUntil).getTime() > Date.now();
};

// What the API sends back about a user (never the ban/delete fields).
export const toPublicUser = (user: LoggedInUser) => {
  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    status: user.status,
    role: user.role,
    roles: user.roles,
  };
};

// Makes the login token.
export const createToken = (userId: string, email: string): string => {
  return jwt.sign({ sub: userId, email }, process.env.JWT_SECRET as string, {
    expiresIn: (process.env.JWT_EXPIRES_IN ||
      "8h") as jwt.SignOptions["expiresIn"],
  });
};

// Reads the login token. Returns the user id, or null if the token is wrong or expired.
export const readToken = (token: string): string | null => {
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET as string);
    return typeof payload === "object" && typeof payload.sub === "string"
      ? payload.sub
      : null;
  } catch {
    return null;
  }
};

// Basic facts about a member, used before an admin changes them.
// Pass the client from queryAsUser so it runs with the admin's permissions.
export const getMemberInfo = async (
  client: PoolClient,
  memberId: string,
): Promise<{ status: string; isAdmin: boolean } | null> => {
  const result = await client.query(
    `select p.status,
            exists (select 1 from public.user_roles r where r.user_id = p.id and r.role = 'admin') as "isAdmin"
     from public.profiles p
     where p.id = $1`,
    [memberId],
  );
  return result.rows[0] ?? null;
};

// Turns the Prospects filters (from the URL) into the names the database function search_leads expects.
// Used by the lead list and by "Pick N leads", so both see exactly the same leads.
export const toLeadSearchFilters = (query: Record<string, any>) => {
  return {
    search: query.search,
    assignee: query.assignee,
    call_status: query.callStatus,
    lead_status: query.leadStatus,
    source: query.source,
    outcome: query.outcome,
    list: query.list,
    csv_source: query.csvFile,
    contact: query.contact,
    called: query.called,
    added: query.added,
    follow_up: query.followUp,
    tz: query.timeZone,
  };
};
