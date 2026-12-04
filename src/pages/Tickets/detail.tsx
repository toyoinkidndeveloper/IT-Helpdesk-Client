import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import Layout from "@/components/layout/layout";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  getTicketByID,
  updateTicket,
  deleteTicket,
  Ticket,
} from "@/services/api/tickets";
import { notify } from "@/lib/toast";
import { format } from "date-fns";
import { ArrowLeft, Save, ShieldCheck, XCircle, Trash2 } from "lucide-react";
import { useAppSelector } from "@/hooks/useAppSelector";
import { ChatSection } from "@/pages/Portal/components/chat/ChatSection";

export default function TicketDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const authUser = useAppSelector(
    (state: any) => state.authUser?.user || state.auth?.user
  );

  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState("");
  const [priority, setPriority] = useState("");
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    if (id) fetchTicket();
  }, [id]);

  const fetchTicket = async () => {
    setLoading(true);
    try {
      const data = await getTicketByID(id as string);
      setTicket(data);
      setStatus(data.status);
      setPriority(data.priority);
    } catch (err: any) {
      notify.error(err.message || "Failed to load ticket");
      navigate("/tickets");
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateStatus = async () => {
    setUpdating(true);
    try {
      await updateTicket(id as string, { status, priority });
      notify.success("Ticket updated successfully");
      fetchTicket();
    } catch (err: any) {
      notify.error(err.message || "Failed to update ticket");
    } finally {
      setUpdating(false);
    }
  };

  const handleAssignToMe = async () => {
    if (!authUser) return;
    setUpdating(true);
    try {
      const payload: any = {
        assigneeId: authUser.id,
        assignee: {
          id: authUser.id,
          fullName: authUser.fullName || authUser.username,
          username: authUser.username,
        },
      };
      if (ticket?.status === "OPEN") {
        payload.status = "IN PROGRESS";
      }
      await updateTicket(id as string, payload);
      notify.success("Ticket assigned to you");
      fetchTicket();
    } catch (err: any) {
      notify.error(err.message || "Failed to assign ticket");
    } finally {
      setUpdating(false);
    }
  };

  const handleDeleteCurrentTicket = async () => {
    if (!id) return;
    if (
      !window.confirm(
        "Apakah Anda yakin ingin menghapus tiket ini secara permanen?"
      )
    ) {
      return;
    }
    setUpdating(true);
    try {
      await deleteTicket(id);
      notify.success("Tiket berhasil dihapus permanen");
      navigate("/tickets");
    } catch (err: any) {
      notify.error(err.message || "Gagal menghapus tiket");
      setUpdating(false);
    }
  };

  const getStatusBadgeStyle = (st: string) => {
    const clean = String(st || "").toUpperCase();
    switch (clean) {
      case "CLOSED":
      case "RESOLVED":
        return "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border-emerald-200/60";
      case "PENDING":
      case "IN PROGRESS":
        return "bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 border-blue-200/60";
      case "CANCELLED":
        return "bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 border-rose-200/60";
      default:
        return "bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 border-amber-200/60";
    }
  };

  if (loading) {
    return (
      <Layout title="Ticket Detail">
        <div className="text-center py-20 text-slate-500 font-semibold animate-pulse">
          Loading ticket details...
        </div>
      </Layout>
    );
  }

  if (!ticket) return null;

  return (
    <Layout title="Ticket Detail">
      <div className="container mx-auto p-4 sm:p-6 space-y-6 max-w-6xl text-left">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="icon"
              className="rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              onClick={() => navigate("/tickets")}
            >
              <ArrowLeft className="h-5 w-5 text-slate-700 dark:text-slate-300" />
            </Button>
            <div>
              <div className="flex flex-wrap items-center gap-3">
                <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                  {ticket.title}
                </h2>
                <Badge
                  variant="outline"
                  className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-md tracking-wider border uppercase ${getStatusBadgeStyle(
                    ticket.status
                  )}`}
                >
                  {ticket.status}
                </Badge>
              </div>
              <p className="text-muted-foreground text-sm flex flex-wrap items-center gap-2 mt-1">
                <span className="font-mono text-blue-600 dark:text-blue-400 font-bold">
                  {ticket.ticketNumber || `TKT-${ticket.id}`}
                </span>
                <span>•</span>
                <span>
                  Requested by{" "}
                  <strong className="font-semibold text-slate-700 dark:text-slate-300">
                    {ticket.requester?.fullName ||
                      ticket.requester?.username ||
                      "User"}
                  </strong>{" "}
                  on{" "}
                  {ticket.createdAt
                    ? format(new Date(ticket.createdAt), "MMM d, yyyy HH:mm")
                    : "-"}
                </span>
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-2 space-y-6">
            <Card className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs">
              <CardHeader className="pb-3">
                <CardTitle className="text-lg font-bold text-slate-800 dark:text-slate-100">
                  Ticket Information
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="whitespace-pre-wrap text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                  {ticket.description}
                </div>
              </CardContent>
            </Card>

            <div className="relative h-[560px] w-full flex flex-col overflow-hidden rounded-2xl">
              <ChatSection
                ticketId={id as string}
                ticketStatus={ticket.status}
                currentUserId={authUser?.id}
              />
            </div>
          </div>

          <div className="space-y-6">
            <Card className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs">
              <CardHeader className="pb-4">
                <CardTitle className="text-lg font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                  <ShieldCheck className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                  Manage Ticket
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-1.5">
                  <div className="text-[11px] uppercase font-bold text-slate-400 tracking-wider">
                    Status
                  </div>
                  <Select value={status} onValueChange={setStatus}>
                    <SelectTrigger className="rounded-xl bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800">
                      <SelectValue placeholder="Status" />
                    </SelectTrigger>
                    <SelectContent className="rounded-xl">
                      <SelectItem value="OPEN">Open</SelectItem>
                      <SelectItem value="IN PROGRESS">In Progress</SelectItem>
                      <SelectItem value="WAITING FOR USER">
                        Waiting for User
                      </SelectItem>
                      <SelectItem value="RESOLVED">Resolved</SelectItem>
                      <SelectItem value="CLOSED">Closed</SelectItem>
                      <SelectItem value="CANCELLED">Cancelled</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <div className="text-[11px] uppercase font-bold text-slate-400 tracking-wider">
                    Priority
                  </div>
                  <Select value={priority} onValueChange={setPriority}>
                    <SelectTrigger className="rounded-xl bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800">
                      <SelectValue placeholder="Priority" />
                    </SelectTrigger>
                    <SelectContent className="rounded-xl">
                      <SelectItem value="LOW">Low</SelectItem>
                      <SelectItem value="MEDIUM">Medium</SelectItem>
                      <SelectItem value="HIGH">High</SelectItem>
                      <SelectItem value="CRITICAL">Critical</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <Button
                  className="w-full mt-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold shadow-xs cursor-pointer"
                  onClick={handleUpdateStatus}
                  disabled={
                    updating ||
                    (status === ticket.status && priority === ticket.priority)
                  }
                >
                  <Save className="h-4 w-4 mr-2" />
                  Save Changes
                </Button>

                {ticket.status !== "CLOSED" && (
                  <Button
                    variant="destructive"
                    className="w-full rounded-xl font-bold shadow-xs cursor-pointer"
                    disabled={updating}
                    onClick={async () => {
                      if (
                        window.confirm(
                          "Are you sure you want to close this ticket?"
                        )
                      ) {
                        setUpdating(true);
                        try {
                          await updateTicket(id as string, {
                            status: "CLOSED",
                          });
                          notify.success("Ticket closed successfully");
                          fetchTicket();
                        } catch (err: any) {
                          notify.error(
                            err.message || "Failed to close ticket"
                          );
                        } finally {
                          setUpdating(false);
                        }
                      }
                    }}
                  >
                    <XCircle className="h-4 w-4 mr-2" />
                    Close Ticket
                  </Button>
                )}

                <Button
                  variant="outline"
                  className="w-full rounded-xl font-bold text-rose-600 hover:text-rose-700 hover:bg-rose-50 border-rose-200 cursor-pointer"
                  disabled={updating}
                  onClick={handleDeleteCurrentTicket}
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  Delete Ticket
                </Button>

                <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3.5 mt-4">
                  <div>
                    <div className="text-slate-400 mb-1 text-[10px] uppercase font-bold tracking-wider">
                      Category
                    </div>
                    <div className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                      {ticket.category?.name || "-"}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-400 mb-1 text-[10px] uppercase font-bold tracking-wider">
                      Department
                    </div>
                    <div className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                      {ticket.department?.name || "-"}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-400 mb-1 text-[10px] uppercase font-bold tracking-wider">
                      Assigned To
                    </div>
                    <div className="text-sm font-semibold text-slate-700 dark:text-slate-300 flex items-center justify-between gap-2">
                      <span>
                        {ticket.assignee?.fullName || "Unassigned"}
                      </span>
                      {!ticket.assignee &&
                        authUser?.role?.name !== "User" &&
                        ticket.status !== "CLOSED" && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={handleAssignToMe}
                            disabled={updating}
                            className="h-7 px-2.5 text-xs font-bold rounded-lg cursor-pointer"
                          >
                            Take
                          </Button>
                        )}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </Layout>
  );
}