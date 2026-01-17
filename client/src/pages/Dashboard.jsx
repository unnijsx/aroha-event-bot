import React, { useState } from 'react';
import { Layout, Menu, Typography, Button } from 'antd';
import { TeamOutlined, FileTextOutlined, LogoutOutlined } from '@ant-design/icons';
import { Routes, Route, useNavigate, useLocation, Navigate } from 'react-router-dom';
import TeamManagement from './TeamManagement';
import ChatLogs from './ChatLogs';

const { Header, Content, Sider } = Layout;
const { Title } = Typography;

const Dashboard = ({ user, onLogout }) => {
    const navigate = useNavigate();
    const location = useLocation();
    const [collapsed, setCollapsed] = useState(false);

    const items = [
        {
            key: '/teams',
            icon: <TeamOutlined />,
            label: 'Team Management',
            onClick: () => navigate('/teams'),
        },
        {
            key: '/logs',
            icon: <FileTextOutlined />,
            label: 'Chat Logs',
            onClick: () => navigate('/logs'),
        }
    ];

    const activeKey = items.find(item => location.pathname.startsWith(item.key))?.key || '/teams';

    return (
        <Layout style={{ minHeight: '100vh', background: 'transparent' }}>
            <Sider
                collapsible
                collapsed={collapsed}
                onCollapse={(value) => setCollapsed(value)}
                style={{ background: 'rgba(15, 12, 41, 0.9)' }}
            >
                <div style={{ height: 60, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '16px' }}>
                    <Title level={4} style={{ color: 'white', margin: 0 }}>
                        {collapsed ? 'A' : 'AROHA'}
                    </Title>
                </div>
                <Menu
                    theme="dark"
                    defaultSelectedKeys={[activeKey]}
                    selectedKeys={[activeKey]}
                    mode="inline"
                    items={items}
                    style={{ background: 'transparent' }}
                />
            </Sider>
            <Layout style={{ background: 'transparent' }}>
                <Header style={{
                    padding: '0 24px',
                    background: 'rgba(15, 12, 41, 0.6)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    backdropFilter: 'blur(10px)'
                }}>
                    <Title level={4} style={{ color: 'white', margin: 0 }}>
                        Control Panel
                    </Title>
                    <Button
                        type="text"
                        icon={<LogoutOutlined />}
                        onClick={onLogout}
                        style={{ color: 'white' }}
                    >
                        Logout
                    </Button>
                </Header>
                <Content style={{ margin: '24px 16px', padding: 24, minHeight: 280, backdropFilter: 'blur(5px)' }}>
                    <Routes>
                        <Route path="/teams" element={<TeamManagement />} />
                        <Route path="/logs" element={<ChatLogs />} />
                        <Route path="/" element={<Navigate to="/teams" />} />
                    </Routes>
                </Content>
            </Layout>
        </Layout>
    );
};

export default Dashboard;
