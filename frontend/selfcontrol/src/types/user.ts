export type ListedUser = {
  id: string;
  name: string;
};

export type UsersResponse = {
  users: ListedUser[];
  page: number;
  size: number;
  hasNext: boolean;
  totalPages: number;
};
