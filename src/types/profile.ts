/**
 * Defines user profile types and role-based access levels.
 *
 * Contains the data models used to represent user profiles and the roles that
 * control access to administrative and testing features within the Memory
 * Gardens application.
 *
 * @packageDocumentation
*/

/**
 * Defines the access levels available to authenticated users.
 *
 * `admin` users have access to all administrative and testing features,
 * `tester` users have access only to testing features, and `null` indicates
 * that no elevated role has been assigned.
 */

export type Role = "admin" | "tester" | null;

export interface Profile {
  id: string;
  email: string | null;
  fullName: string | null;
  avatarUrl: string | null;
  role: Role;
}