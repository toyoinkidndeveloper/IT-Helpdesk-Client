import Layout from "@/components/layout/layout";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { AsyncGetUserDetailActionCreator } from "@/store/users/action";
import { useAppSelector } from "@/hooks/useAppSelector";
import { useAppDispatch } from "@/hooks/useAppDispatch";
import { useEffect } from "react";
import { Badge } from "@/components/ui/badge";
import { useParams, useNavigate } from "react-router-dom";
import { formatDate } from "@/lib/format-date";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";

const detailUserDict = {
  id: {
    home: "Beranda",
    users: "Pengguna",
    pageTitle: "Detail Pengguna",
    backToUsers: "Kembali ke Daftar Pengguna",
    cardTitle: "Detail Pengguna",
    cardDescription: "Informasi lengkap mengenai pengguna",
    username: "Nama Pengguna (Username)",
    fullName: "Nama Lengkap",
    email: "Alamat Email",
    role: "Peran (Role)",
    position: "Jabatan",
    departments: "Departemen",
    noDepartments: "Belum ada departemen yang ditetapkan",
    createdAt: "Tanggal Dibuat",
    updatedAt: "Terakhir Diperbarui",
  },
  en: {
    home: "Home",
    users: "Users",
    pageTitle: "User Detail",
    backToUsers: "Back to Users",
    cardTitle: "User Detail",
    cardDescription: "Detailed information about the user",
    username: "Username",
    fullName: "Full Name",
    email: "Email",
    role: "Role",
    position: "Position",
    departments: "Departments",
    noDepartments: "No departments assigned",
    createdAt: "Created At",
    updatedAt: "Last Updated",
  },
  ja: {
    home: "ホーム",
    users: "ユーザー",
    pageTitle: "ユーザー詳細",
    backToUsers: "ユーザー一覧へ戻る",
    cardTitle: "ユーザー詳細",
    cardDescription: "ユーザーの詳細情報",
    username: "ユーザー名",
    fullName: "フルネーム",
    email: "メールアドレス",
    role: "役割",
    position: "役職",
    departments: "部署",
    noDepartments: "割り当てられた部署はありません",
    createdAt: "作成日時",
    updatedAt: "更新日時",
  },
};

export default function UserDetail() {
  const { usersDetail } = useAppSelector((state: any) => state.users || {});
  const dispatch = useAppDispatch();
  const { id } = useParams();
  const navigate = useNavigate();
  const { language } = useLanguage();
  const currentLang = (language || "id") as "id" | "en" | "ja";
  const tx = detailUserDict[currentLang] || detailUserDict.en;

  const handleCancel = () => {
    navigate(-1);
  };

  useEffect(() => {
    if (!id) return;
    dispatch(AsyncGetUserDetailActionCreator(Number(id)) as any);
  }, [dispatch, id]);

  return (
    <Layout
      title={tx.pageTitle}
      items={[
        { label: tx.home, href: "/" },
        { label: tx.users, href: "/users" },
      ]}
    >
      <div className="container mx-auto px-4 sm:px-6 py-4">
        <Button
          variant="ghost"
          onClick={handleCancel}
          className="mb-4 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 px-3 cursor-pointer"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          {tx.backToUsers}
        </Button>

        {usersDetail && (
          <Card className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs rounded-xl">
            <CardHeader className="pb-4">
              <CardTitle className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                {tx.cardTitle}
              </CardTitle>
              <CardDescription className="text-sm text-slate-500">
                {tx.cardDescription}
              </CardDescription>
            </CardHeader>

            <CardContent className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              <div className="space-y-2">
                <Label htmlFor="username">{tx.username}</Label>
                <Input
                  id="username"
                  value={usersDetail?.username || ""}
                  readOnly
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="fullName">{tx.fullName}</Label>
                <Input
                  id="fullName"
                  value={usersDetail?.fullName || ""}
                  readOnly
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">{tx.email}</Label>
                <Input
                  id="email"
                  type="email"
                  value={usersDetail?.email || ""}
                  readOnly
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="role">{tx.role}</Label>
                <Input
                  id="role"
                  value={usersDetail?.role?.name || "-"}
                  readOnly
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="position">{tx.position}</Label>
                <Input
                  id="position"
                  value={usersDetail?.position || "-"}
                  readOnly
                />
              </div>

              <div className="space-y-2 md:col-span-2">
                <Label>{tx.departments}</Label>
                <div className="flex items-center py-2 flex-wrap gap-2 border border-slate-200 dark:border-slate-800 rounded-lg px-3 min-h-[40px]">
                  {Array.isArray(usersDetail?.departments) &&
                  usersDetail.departments.length > 0 ? (
                    usersDetail.departments.map((dept: any, idx: number) => (
                      <Badge
                        key={dept?.department?.id || dept?.id || idx}
                        className="bg-blue-600 text-white rounded-full px-3 py-1 text-xs font-medium border-0"
                      >
                        {dept?.department?.name || dept?.name}
                      </Badge>
                    ))
                  ) : (
                    <Badge variant="outline">{tx.noDepartments}</Badge>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="createdAt">{tx.createdAt}</Label>
                <Input
                  id="createdAt"
                  value={
                    usersDetail?.createdAt
                      ? formatDate(usersDetail.createdAt)
                      : ""
                  }
                  readOnly
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="updatedAt">{tx.updatedAt}</Label>
                <Input
                  id="updatedAt"
                  value={
                    usersDetail?.updatedAt
                      ? formatDate(usersDetail.updatedAt)
                      : ""
                  }
                  readOnly
                />
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </Layout>
  );
}