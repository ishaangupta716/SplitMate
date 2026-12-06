import { api } from './client';

export type GroupRole = 'OWNER' | 'MEMBER';

export interface GroupMember {
  userId: number;
  name: string;
  email: string;
  role: GroupRole;
  joinedAt: string;
}

export interface Group {
  id: number;
  name: string;
  description: string | null;
  createdById: number;
  createdByName: string;
  createdAt: string;
  memberCount: number;
  members: GroupMember[];
}

export interface GroupInput {
  name: string;
  description: string;
}

export async function getGroups(): Promise<Group[]> {
  const { data } = await api.get<Group[]>('/groups');
  return data;
}

export async function getGroup(groupId: number): Promise<Group> {
  const { data } = await api.get<Group>(`/groups/${groupId}`);
  return data;
}

export async function createGroup(input: GroupInput): Promise<Group> {
  const { data } = await api.post<Group>('/groups', input);
  return data;
}

export async function updateGroup(groupId: number, input: GroupInput): Promise<Group> {
  const { data } = await api.put<Group>(`/groups/${groupId}`, input);
  return data;
}

export async function deleteGroup(groupId: number): Promise<void> {
  await api.delete(`/groups/${groupId}`);
}

export async function getGroupMembers(groupId: number): Promise<GroupMember[]> {
  const { data } = await api.get<GroupMember[]>(`/groups/${groupId}/members`);
  return data;
}

export async function addGroupMember(groupId: number, email: string): Promise<Group> {
  const { data } = await api.post<Group>(`/groups/${groupId}/members`, { email });
  return data;
}

export async function removeGroupMember(groupId: number, userId: number): Promise<void> {
  await api.delete(`/groups/${groupId}/members/${userId}`);
}
