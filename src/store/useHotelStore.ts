import { create } from "zustand";

export type RoomStatus = "Clean" | "Dirty" | "Out of Order" | "Occupied";
export type RoomType = "Single" | "Double" | "Suite";

export interface Room {
  id: number;
  number: string;
  type: RoomType;
  status: RoomStatus;
  floor: number;
  price: number;
}

interface HotelState {
  rooms: Room[];
  setRooms: (rooms: Room[]) => void;
  updateRoomStatus: (roomId: number, status: RoomStatus) => void;
}

export const useHotelStore = create<HotelState>((set) => ({
  rooms: [],
  setRooms: (rooms) => set({ rooms }),
  updateRoomStatus: (roomId, status) =>
    set((state) => ({
      rooms: state.rooms.map((room) =>
        room.id === roomId ? { ...room, status } : room
      ),
    })),
}));
