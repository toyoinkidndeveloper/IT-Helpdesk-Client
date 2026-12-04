import { useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Building2, Layers, Users, Mail, ShieldCheck } from "lucide-react";
import { asyncGetDepartmentByIDActionCreator } from "@/store/departments/action";
import { useAppSelector } from "@/hooks/useAppSelector";
import { useAppDispatch } from "@/hooks/useAppDispatch";
import Layout from "@/components/layout/layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useLanguage } from "@/context/LanguageContext";
import { getTranslation } from "@/translations";

export default function DepartmentDetailPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { id } = useParams();
  const { language } = useLanguage();
  const t = (key: string) => getTranslation(language, key);

  const { departmentDetail, loading } = useAppSelector(
    (state: any) => state.departments
  );

  useEffect(() => {
    if (id) {
      dispatch(asyncGetDepartmentByIDActionCreator(id as string));
    }
  }, [dispatch, id]);

  const hierarchies = Array.isArray(departmentDetail?.hierarchies)
    ? departmentDetail.hierarchies
    : [];
  const deptUsers = Array.isArray(departmentDetail?.users)
    ? departmentDetail.users
    : [];

  return (
    <Layout
      title={departmentDetail?.name || t("departments.actions.view")}
      items={[
        { label: t("common.home"), href: "/" },
        { label: t("sidebar.departments"), href: "/departments" },
      ]}
    >
      <div className="w-full max-w-5xl mx-auto p-4 sm:p-6 flex flex-col gap-5">
        {/* Tombol Kembali */}
        <div className="flex items-center justify-between">
          <Button
            type="button"
            variant="ghost"
            onClick={() => navigate("/departments")}
            className="text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white gap-2 px-2 cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>
              {t("common.back")} {t("sidebar.departments")}
            </span>
          </Button>
        </div>

        {/* Kartu Informasi Utama Departemen */}
        <Card className="w-full rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
          <CardHeader className="border-b border-slate-100 dark:border-slate-800/80 pb-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="flex items-start gap-3.5">
                <div className="p-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 shrink-0">
                  <Building2 className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <CardTitle className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 break-words">
                    {loading
                      ? t("common.loading")
                      : departmentDetail?.name || "-"}
                  </CardTitle>
                  <CardDescription className="text-sm text-slate-500 dark:text-slate-400 mt-1 break-words">
                    {departmentDetail?.description ||
                      t("roles.noDescription")}
                  </CardDescription>
                </div>
              </div>

              {departmentDetail && (
                <div className="flex items-center gap-2 shrink-0">
                  <Badge variant="outline" className="font-mono text-xs px-2.5 py-1">
                    {departmentDetail.code ||
                      departmentDetail.departmentCode ||
                      `DEP-${departmentDetail.id}`}
                  </Badge>
                  <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:text-emerald-400 border-0 text-xs px-2.5 py-1">
                    {departmentDetail.status || t("departments.status.active")}
                  </Badge>
                </div>
              )}
            </div>
          </CardHeader>

          <CardContent className="pt-4 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div className="p-3.5 rounded-xl bg-slate-50/80 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <span className="text-slate-500 dark:text-slate-400 flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-blue-600" />
                {t("roles.columns.permissions")} / Hierarchies
              </span>
              <span className="font-semibold text-slate-800 dark:text-slate-100">
                {hierarchies.length}
              </span>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50/80 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <span className="text-slate-500 dark:text-slate-400 flex items-center gap-2">
                <Users className="h-4 w-4 text-blue-600" />
                {t("departments.columns.usersCount")}
              </span>
              <span className="font-semibold text-slate-800 dark:text-slate-100">
                {deptUsers.length}
              </span>
            </div>
          </CardContent>
        </Card>

        {/* Kartu Hierarchies */}
        <Card className="w-full rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Layers className="h-4 w-4 text-blue-600" />
              Hierarchies
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto rounded-lg border border-slate-200/80 dark:border-slate-800">
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50 dark:bg-slate-900/60">
                    <TableHead className="font-semibold w-28">Level</TableHead>
                    <TableHead className="font-semibold">
                      {t("users.columns.fullName")}
                    </TableHead>
                    <TableHead className="font-semibold">
                      {t("users.columns.email")}
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {hierarchies.length > 0 ? (
                    hierarchies.map((h: any) => (
                      <TableRow key={h.id}>
                        <TableCell>
                          <Badge variant="secondary">Level {h.level}</Badge>
                        </TableCell>
                        <TableCell className="font-medium text-slate-800 dark:text-slate-100">
                          {h.user?.fullName || h.user?.username || "-"}
                        </TableCell>
                        <TableCell className="text-slate-600 dark:text-slate-300">
                          {h.user?.email || "-"}
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell
                        colSpan={3}
                        className="text-center py-8 text-sm text-slate-500 dark:text-slate-400"
                      >
                        {t("common.noData")}
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

        {/* Kartu Users in Department */}
        <Card className="w-full rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Users className="h-4 w-4 text-blue-600" />
              {t("sidebar.users")} ({t("sidebar.departments")})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {deptUsers.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {deptUsers.map((u: any, index: number) => {
                  const person = u.user || u;
                  return (
                    <div
                      key={person?.id || index}
                      className="p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/40 flex flex-col gap-1"
                    >
                      <span className="font-semibold text-sm text-slate-800 dark:text-slate-100">
                        {person?.fullName || person?.username || "-"}
                      </span>
                      <span className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                        <Mail className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">{person?.email || "-"}</span>
                      </span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="py-8 text-center rounded-xl border border-dashed border-slate-200 dark:border-slate-800 text-sm text-slate-500 dark:text-slate-400">
                {t("users.noUsers")}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}