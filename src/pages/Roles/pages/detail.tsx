import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import Layout from "@/components/layout/layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Loader2 } from "lucide-react";
import { fetchWithAuth, BASE_URL } from "@/services/api/client";
import { notify } from "@/lib/toast";

export default function DetailRole() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [role, setRole] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;

    const loadRoleDetail = async () => {
      setLoading(true);
      try {
        const response = await fetchWithAuth(`${BASE_URL}/roles/${id}`);
        const json = await response.json();
        const roleData = json?.data?.role || json?.data || json;
        setRole(roleData);
      } catch (error) {
        console.error("Failed to fetch role detail:", error);
        notify.error("Failed to load role details");
      } finally {
        setLoading(false);
      }
    };

    loadRoleDetail();
  }, [id]);

  const rolePermissions = Array.isArray(role?.permissions)
    ? role.permissions.map((p: any) => p?.permission || p)
    : [];

  return (
    <Layout
      title="Role Detail"
      items={[
        {
          label: "Roles",
          href: "/roles",
        },
      ]}
    >
      <div className="container mx-auto px-4 sm:px-6 py-4">
        <Button
          variant="ghost"
          onClick={() => navigate("/roles")}
          className="text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 px-3"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Roles
        </Button>

        <Card className="mt-4 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs rounded-xl">
          <CardHeader className="pb-4">
            <CardTitle className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              Role Detail{role?.name ? `: ${role.name}` : ""}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-6 w-6 animate-spin text-blue-600" />
              </div>
            ) : (
              <div className="space-y-6">
                <div className="space-y-2">
                  <Label>Role Name</Label>
                  <Input value={role?.name || "-"} readOnly />
                </div>

                <div className="space-y-2">
                  <Label>Description</Label>
                  <Textarea
                    value={role?.description || "-"}
                    rows={3}
                    readOnly
                  />
                </div>

                <div className="space-y-3">
                  <Label>Assigned Permissions ({rolePermissions.length})</Label>
                  <div className="grid gap-3 rounded-lg border border-slate-200/80 dark:border-slate-800 p-4 max-h-96 overflow-y-auto">
                    {rolePermissions.length === 0 ? (
                      <p className="text-sm text-muted-foreground text-center py-4">
                        No permissions assigned
                      </p>
                    ) : (
                      rolePermissions.map((perm: any, idx: number) => (
                        <div
                          key={perm?.id || idx}
                          className="flex items-center justify-between rounded-lg border border-slate-200/80 dark:border-slate-800 p-3.5"
                        >
                          <div>
                            <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                              {perm?.displayName || perm?.name}
                            </p>
                            {perm?.description && (
                              <p className="text-xs text-slate-500 mt-1">
                                {perm.description}
                              </p>
                            )}
                          </div>
                          <Badge className="bg-blue-600 text-white border-0">
                            Active
                          </Badge>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}