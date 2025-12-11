package main

import (
	"context"
	"encoding/json"
	"log"
	"net/http"
	"sync"

	"github.com/coder/websocket"
	"github.com/coder/websocket/wsjson"
	"github.com/google/uuid"
	gonanoid "github.com/matoous/go-nanoid/v2"
)

type SignalingServer struct {
	mu    sync.RWMutex
	rooms map[string]*Room
}

type Participant struct {
	Conn *websocket.Conn
	Mu   sync.Mutex
}

type Room struct {
	id string
	mu sync.Mutex
	p1 *Participant
	p2 *Participant
}

type ReadMessage struct {
	Id    string          `json:"id"`
	Event string          `json:"event"`
	Data  json.RawMessage `json:"data"`
}
type WriteMessage struct {
	Id    string `json:"id"`
	Code  string `json:"code"`
	Event string `json:"event"`
	Data  any    `json:"data"`
}
type EnteredRoomPayload struct {
	RoomID string `json:"roomId"`
}

func NewRoom(id string) *Room {
	return &Room{id: id}
}

func WriteJSON(ctx context.Context, p *Participant, v interface{}) error {
	p.Mu.Lock()
	defer p.Mu.Unlock()
	return wsjson.Write(ctx, p.Conn, v)
}

func (r *Room) GetPeer(current *Participant) *Participant {
	r.mu.Lock()
	defer r.mu.Unlock()
	if r.p1 == current {
		return r.p2
	}
	if r.p2 == current {
		return r.p1
	}
	return nil
}

func (r *Room) AddClient(p *Participant) bool {
	r.mu.Lock()
	defer r.mu.Unlock()
	if r.p1 == nil {
		r.p1 = p
		return true
	}
	if r.p2 == nil {
		r.p2 = p
		return true
	}
	return false
}

func (r *Room) RemoveClient(p *Participant) bool {
	r.mu.Lock()
	defer r.mu.Unlock()
	if r.p1 == p {
		r.p1 = nil
	}
	if r.p2 == p {
		r.p2 = nil
	}
	// Return true if room is completely empty
	return r.p1 == nil && r.p2 == nil
}

func (server *SignalingServer) LeaveRoom(ctx context.Context, room *Room, p *Participant) {
	if room == nil {
		return
	}

	peer := room.GetPeer(p)
	if peer != nil {
		_ = WriteJSON(ctx, peer, WriteMessage{
			Event: "leavedRoom",
		})
	}

	log.Printf("Client leaving room %s", room.id)
	isRoomEmpty := room.RemoveClient(p)

	if isRoomEmpty {
		server.mu.Lock()
		if _, ok := server.rooms[room.id]; ok {
			delete(server.rooms, room.id)
			log.Printf("Room %s destroyed (empty)", room.id)
		}
		server.mu.Unlock()
	}
}

func (server *SignalingServer) ServeHTTP(w http.ResponseWriter, request *http.Request) {
	ctx := request.Context()

	c, err := websocket.Accept(w, request, &websocket.AcceptOptions{
		InsecureSkipVerify: true,
	})
	if err != nil {
		log.Printf("%v", err)
		return
	}
	defer c.CloseNow()

	participant := &Participant{Conn: c}
	log.Printf("one client connected")

	var room *Room

	defer func() {
		log.Println("connection closed")
		if room != nil {
			server.LeaveRoom(ctx, room, participant)
		}
	}()

	for {
		var msg ReadMessage
		err = wsjson.Read(ctx, c, &msg)
		if err != nil {
			return
		}

		switch msg.Event {
		case "created-room":
			if room != nil {
				WriteJSON(ctx, participant, WriteMessage{
					Id: msg.Id, Code: "already-in-room", Event: "failed",
				})
				continue
			}
			log.Printf("created new room")

			roomId, _ := gonanoid.New(6)
			newRoom := NewRoom(roomId)
			newRoom.AddClient(participant)

			server.mu.Lock()
			server.rooms[roomId] = newRoom
			server.mu.Unlock()

			room = newRoom

			WriteJSON(ctx, participant, WriteMessage{
				Id: msg.Id, Code: "created-room", Event: "succeed", Data: roomId,
			})

		case "joined-room":
			var payload EnteredRoomPayload
			if err := json.Unmarshal(msg.Data, &payload); err != nil {
				continue
			}
			log.Printf("joined room %s", payload.RoomID)

			if room != nil {
				WriteJSON(ctx, participant, WriteMessage{
					Id: msg.Id, Code: "already-in-room", Event: "failed",
				})
				continue
			}

			server.mu.RLock()
			existingRoom, exists := server.rooms[payload.RoomID]
			server.mu.RUnlock()

			if !exists {
				WriteJSON(ctx, participant, WriteMessage{
					Id: msg.Id, Code: "no-such-room", Event: "failed",
				})
				continue
			}

			if ok := existingRoom.AddClient(participant); !ok {
				WriteJSON(ctx, participant, WriteMessage{
					Id: msg.Id, Code: "room-full", Event: "failed",
				})
				continue
			}

			room = existingRoom

			WriteJSON(ctx, participant, WriteMessage{
				Id: msg.Id, Code: "joined-room", Event: "succeed", Data: payload.RoomID,
			})

			peer := room.GetPeer(participant)
			if peer != nil {
				WriteJSON(ctx, peer, WriteMessage{
					Id:    uuid.NewString(),
					Event: "peer-joined",
				})
			}

		case "leaved-room":
			if room == nil {
				WriteJSON(ctx, participant, WriteMessage{
					Id: msg.Id, Code: "not-in-room", Event: "failed",
				})
				continue
			}

			server.LeaveRoom(ctx, room, participant)

			WriteJSON(ctx, participant, WriteMessage{
				Id:    msg.Id,
				Code:  "left-room",
				Event: "succeed",
			})

			room = nil

		default:
			if room == nil {
				continue
			}
			peer := room.GetPeer(participant)
			if peer != nil {
				WriteJSON(ctx, peer, WriteMessage{
					Id:    msg.Id,
					Event: msg.Event,
					Data:  msg.Data,
				})
			}
		}
	}
}
