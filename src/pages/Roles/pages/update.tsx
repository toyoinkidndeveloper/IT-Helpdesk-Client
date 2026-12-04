import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useAppDispatch } from "@/hooks/useAppDispatch";
import { useAppSelector } from "@/hooks/useAppSelector";
import Layout from "@/components/layout/layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { ArrowLeft, Save, Loader2 } from "lucide-react";
import * as roleActions from "@/store/roles/action";
import { fetchWithAuth, BASE_URL } from "@/services/api/client";
import { notify } from "@/lib/toast";

export default function UpdateRole() {
  const { id } = useParams();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [selectedPermissions, setSelectedPermissions] = useState<number[]>([]);
  const [fetchingDetail, setFetchingDetail] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const { permissions = [], loading } = useAppSelector(
    (state: any) => state.roles || {}
  );

  const safePermissions = Array.isArray(permissions) ? permissions : [];

  useEffect(() => {
    if (typeof roleActions.asyncGetAllPermissionsActionCreator === "function") {
      dispatch(roleActions.asyncGetAllPermissionsActionCreator() as any);
    }
  }, [dispatch]);

  useEffect(() => {
    if (!id) return;

    const loadRoleDetail = async () => {
      setFetchingDetail(true);
      try {
        const response = await fetchWithAuth(`${BASE_URL}/roles/${id}`);
        const json = await response.json();
        const roleData = json?.data?.role || json?.data || json;

        if (roleData) {
          setName(roleData.name || "");
          setDescription(roleData.description || "");

          if (Array.isArray(roleData.permissions)) {
            const permIds = roleData.permissions
              .map((p: any) =>
                typeof p === "number"
                  ? p
                  : p?.permission?.id ?? p?.permissionId ?? p?.id
              )
              .filter((pid: any) => typeof pid === "number");
            setSelectedPermissions(permIds);
          } else if (Array.isArray(roleData.permissionIds)) {
            setSelectedPermissions(roleData.permissionIds);
          }
        }
      } catch (error) {
        console.error("Failed to fetch role detail:", error);
        notify.error("Failed to load role details");
      } finally {
        setFetchingDetail(false);
      }
    };

    loadRoleDetail();
  }, [id]);

  const handlePermissionToggle = (permissionId: number) => {
    setSelectedPermissions((prev) =>
      prev.includes(permissionId)
        ? prev.filter((item) => item !== permissionId)
        : [...prev, permissionId]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !name.trim()) return;

    const payload = {
      name: name.trim(),
      description: description.trim() || undefined,
      permissionIds: selectedPermissions,
    };

    setSubmitting(true);
    try {
      const updateAction =
        (roleActions as any).asyncUpdateRoleActionCreator ||
        (roleActions as any).AsyncUpdateRoleActionCreator;

      if (typeof updateAction === "function") {
        await dispatch(updateAction(Number(id), payload) as any);
      } else {
        const response = await fetchWithAuth(`${BASE_URL}/roles/${id}`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        });
        const json = await response.json();
        if (!response.ok) {
          throw new Error(json?.message || "Failed to update role");
        }
        notify.success("Role updated successfully");
      }

      navigate("/roles");
    } catch (error: any) {
      console.error("Failed to update role:", error);
      notify.error(error?.message || "Failed to update role");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Layout
      title="Update Role"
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
              Update Role{name ? `: ${name}` : ""}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {fetchingDetail ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-6 w-6 animate-spin text-blue-600" />
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="space-y-2">
                  <Label
                    htmlFor="name"
                    className="text-sm font-medium text-slate-800 dark:text-slate-200"
                  >
                    Role Name <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Project Manager"
                    className="bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 h-10 rounded-lg"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label
                    htmlFor="description"
                    className="text-sm font-medium text-slate-800 dark:text-slate-200"
                  >
                    Description
                  </Label>
                  <Textarea
                    id="description"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Optional description for this role..."
                    rows={3}
                    className="bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 rounded-lg"
                  />
                </div>

                <div className="space-y-3">
                  <Label className="text-sm font-medium text-slate-800 dark:text-slate-200">
                    Permissions
                  </Label>

                  {loading ? (
                    <div className="flex items-center justify-center py-8">
                      <Loader2 className="h-6 w-6 animate-spin text-blue-600" />
                    </div>
                  ) : (
                    <div className="grid gap-3 rounded-lg border border-slate-200/80 dark:border-slate-800 p-4 max-h-96 overflow-y-auto">
                      {safePermissions.length === 0 ? (
                        <p className="text-sm text-muted-foreground text-center py-4">
                          No permissions available
                        </p>
                      ) : (
                        safePermissions.map((permission: any) => (
                          <div
                            key={permission.id}
                            className="flex items-center space-x-3.5 rounded-lg border border-slate-200/80 dark:border-slate-800 p-3.5 hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors"
                          >
                            <Checkbox
                              className="cursor-pointer data-[state=checked]:bg-blue-600 data-[state=checked]:border-blue-600"
                              id={`permission-${permission.id}`}
                              checked={selectedPermissions.includes(
                                permission.id
                              )}
                              onCheckedChange={() =>
                                handlePermissionToggle(permission.id)
                              }
                            />
                            <div className="flex-1">
                              <label
                                htmlFor={`permission-${permission.id}`}
                                className="text-sm font-medium leading-none text-slate-900 dark:text-slate-100 peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
                              >
                                {permission.displayName || permission.name}
                              </label>
                              {permission.description && (
                                <p className="text-xs text-slate-500 mt-1">
                                  {permission.description}
                                </p>
                              )}
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  )}

                  <p className="text-sm text-slate-500">
                    Selected: {selectedPermissions.length} permission
                    {selectedPermissions.length !== 1 ? "s" : ""}
                  </p>
                </div>

                <div className="flex gap-2 justify-end pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => navigate("/roles")}
                    className="bg-slate-100 hover:bg-slate-200 text-blue-600 border-0 rounded-lg px-4"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={submitting || loading || !name.trim()}
                    className="bg-blue-600 hover:bg-blue-700 text-white rounded-lg px-4"
                  >
                    <Save className="mr-2 h-4 w-4" />
                    {submitting ? "Updating..." : "Update Role"}
                  </Button>
                </div>
              </form>
            )}
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}