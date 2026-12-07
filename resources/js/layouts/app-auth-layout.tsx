import {Card, Typography} from "antd";
import {Link} from "@inertiajs/react";
import {home} from "@/routes";
import logo from "@/assets/logo.svg";
import React from "react";

interface AuthLayoutProps {
  title?: string;
  description?: string;
  children: React.ReactNode;
}

const AppAuthLayout: React.FC<AuthLayoutProps> = ({title = '', description = '', children}) => {
  return (
    <main className="flex min-h-dvh items-center justify-center">
      <Card className="w-full max-w-96">
        <Link href={home()} className="flex items-center justify-center mb-3">
          <img className={"w-9 mr-2"} src={logo} alt="logo"/>
          <span className={"font-semibold text-[20px] mr-2"}>XinAdmin</span>
        </Link>
        <div className="text-center mb-4">
          <Typography.Title level={4} style={{marginTop: 0, marginBottom: 8}}>
            {title}
          </Typography.Title>
          <Typography.Text type="secondary">
            {description}
          </Typography.Text>
        </div>
        {children}
      </Card>
    </main>
  );
}

export default AppAuthLayout;
