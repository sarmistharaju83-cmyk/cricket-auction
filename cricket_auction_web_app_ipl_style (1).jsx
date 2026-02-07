/*
FULLY REAL-TIME IPL-STYLE CRICKET AUCTION SYSTEM
REAL-TIME ENABLED USING SOCKET.IO

HOW THIS WORKS IN REAL LIFE:
- ONE backend Socket.IO server (authoritative auction state)
- ALL devices (Admin / Teams / Projector) connect to it
- Any bid instantly syncs everywhere
- No refresh, no mismatch, no cheating
*/

import { useState, useEffect } from "react";
import { io } from "socket.io-client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

/* ---------------- SOCKET CONNECTION ---------------- */
const socket = io("http://localhost:4000"); // change to deployed backend URL

const INITIAL_PURSE = 5000;
const TIMER_START = 10;

export default function IPLAuction() {
  const [mode, setMode] = useState("hall");

  const [teams, setTeams] = useState([]);
  const [players, setPlayers] = useState([]);
  const [unsold, setUnsold] = useState([]);

  const [currentPlayer, setCurrentPlayer] = useState(null);
  const [currentBid, setCurrentBid] = useState(0);
  const [highestTeam, setHighestTeam] = useState(null);
  const [timer, setTimer] = useState(TIMER_START);

  /* ---------------- RECEIVE STATE FROM SERVER ---------------- */
  useEffect(() => {
    socket.on("state", (state) => {
      setTeams(state.teams);
      setPlayers(state.players);
      setUnsold(state.unsold);
      setCurrentPlayer(state.currentPlayer);
      setCurrentBid(state.currentBid);
      setHighestTeam(state.highestTeam);
      setTimer(state.timer);
    });

    return () => socket.off("state");
  }, []);

  /* ---------------- ADMIN ACTIONS ---------------- */
  const startAuction = (playerId) => socket.emit("startAuction", playerId);
  const sellPlayer = () => socket.emit("sellPlayer");
  const markUnsold = () => socket.emit("unsoldPlayer");
  const startReauction = () => socket.emit("startReauction");

  /* ---------------- TEAM ACTION ---------------- */
  const placeBid = (teamName, amount) => {
    socket.emit("placeBid", { teamName, amount });
  };

  /* ---------------- UI ---------------- */
  return (
    <div className="min-h-screen bg-black text-white p-4">

      {/* MODE SWITCH */}
      <div className="flex justify-center gap-2 mb-4">
        <Button onClick={() => setMode("hall")}>Auction Hall</Button>
        <Button onClick={() => setMode("team")}>Team</Button>
        <Button onClick={() => setMode("admin")}>Admin</Button>
      </div>

      {/* TEAM PURSE */}
      <div className="grid grid-cols-3 gap-3 mb-6">
        {teams.map(t => (
          <Card key={t.name} className="border border-yellow-500">
            <CardContent className="text-center">
              <h2 className="font-bold">{t.name}</h2>
              <p className="text-yellow-400">₹{t.purse}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* AUCTION HALL */}
      {mode === "hall" && currentPlayer && (
        <Card className="border-2 border-red-600 animate-pulse">
          <CardContent className="text-center space-y-2">
            <h2 className="text-3xl font-bold">{currentPlayer.name}</h2>
            <Badge>{currentPlayer.role}</Badge>
            <p className="text-4xl text-green-400">₹{currentBid}</p>
            <p className="text-red-400 text-2xl">⏱ {timer}s</p>
            {highestTeam && <Badge className="bg-yellow-500">{highestTeam}</Badge>}
          </CardContent>
        </Card>
      )}

      {/* TEAM BIDDING */}
      {mode === "team" && currentPlayer && (
        <div className="fixed bottom-0 left-0 right-0 bg-gray-900 p-3 grid grid-cols-3 gap-2">
          {teams.map(t => (
            <Button key={t.name} onClick={() => placeBid(t.name, 50)}>
              {t.name} +50
            </Button>
          ))}
        </div>
      )}

      {/* ADMIN PANEL */}
      {mode === "admin" && (
        <div className="text-center">
          {!currentPlayer && players.map(p => (
            <Button key={p.id} className="m-1" onClick={() => startAuction(p.id)}>
              {p.name}
            </Button>
          ))}

          {timer === 0 && currentPlayer && (
            <div className="mt-4 flex justify-center gap-3">
              <Button onClick={sellPlayer}>SOLD</Button>
              <Button variant="secondary" onClick={markUnsold}>UNSOLD</Button>
            </div>
          )}

          {!players.length && unsold.length > 0 && (
            <Button className="mt-4" onClick={startReauction}>Start Re-Auction</Button>
          )}
        </div>
      )}
    </div>
  );
}
