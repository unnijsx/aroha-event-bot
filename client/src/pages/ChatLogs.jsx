import React, { useState, useEffect } from 'react';
import { Card, List, Typography, Tag, App as AntdApp } from 'antd';
import { MessageOutlined, ClockCircleOutlined, UserOutlined } from '@ant-design/icons';
import api from '../services/api';
import { io } from "socket.io-client";

const { Title, Text } = Typography;

const ChatLogs = () => {
    const { message } = AntdApp.useApp();
    const [logs, setLogs] = useState([]);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        // Initial Fetch
        fetchLogs();

        // Socket Connection
        const socket = io('http://localhost:5000');

        socket.on('connect', () => {
            console.log("Connected to Socket Server");
        });

        socket.on('new-log', (newLog) => {
            setLogs(prevLogs => [newLog, ...prevLogs]);
            message.info(`New message from ${newLog.team}`);
        });

        return () => {
            socket.disconnect();
        };
    }, []);

    const fetchLogs = async () => {
        setLoading(true);
        try {
            const res = await api.get('/logs');
            setLogs(res.data);
        } catch (error) {
            console.error(error);
            // Silent fail on fetch if bot offline, socket might still work
        } finally {
            setLoading(false);
        }
    };

    return (
        <div>
            <Title level={2} style={{ color: 'white', marginBottom: 20 }}>Chat Logs</Title>
            <div style={{ maxHeight: '80vh', overflowY: 'auto' }}>
                <List
                    grid={{ gutter: 16, column: 1 }}
                    dataSource={logs}
                    loading={loading}
                    renderItem={item => (
                        <List.Item>
                            <Card
                                bordered={false}
                                style={{
                                    background: 'rgba(30, 30, 40, 0.6)',
                                    backdropFilter: 'blur(10px)',
                                    marginBottom: 10
                                }}
                            >
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                    <div>
                                        <Tag color="cyan">{item.team || 'Unknown Team'}</Tag>
                                        <Tag color={item.role === 'LANCER' ? 'blue' : 'purple'}>{item.role === 'JESTER' ? 'JUSTER' : item.role || 'System'}</Tag>
                                        <Text style={{ color: 'rgba(255,255,255,0.7)', marginLeft: 8 }}>
                                            <UserOutlined /> {item.user || 'Unknown User'}
                                        </Text>
                                    </div>
                                    <Text type="secondary" style={{ fontSize: '12px' }}>
                                        <ClockCircleOutlined /> {item.time ? item.time : new Date(item.timestamp).toLocaleTimeString()}
                                    </Text>
                                </div>
                                <div style={{ marginTop: 12, color: 'white', fontSize: '15px' }}>
                                    {item.content || <Text italic type="secondary">(No Content / Embed)</Text>}
                                </div>
                                {item.isLegacy && <div style={{ marginTop: 5, fontSize: '10px', color: 'gray' }}>Legacy Text Format</div>}
                            </Card>
                        </List.Item>
                    )}
                />
            </div>
        </div>
    );
};

export default ChatLogs;
