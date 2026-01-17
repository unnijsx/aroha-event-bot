import React, { useState, useEffect } from 'react';
import { Card, Table, Button, Input, Modal, Select, Tag, App, Row, Col, Typography, Space } from 'antd';
import { PlusOutlined, UserAddOutlined, DeleteOutlined, ExclamationCircleOutlined } from '@ant-design/icons';
import api from '../services/api';

const { Title } = Typography;
const { Option } = Select;

const TeamManagement = () => {
    const { message } = App.useApp();
    const [teams, setTeams] = useState([]);
    const [loading, setLoading] = useState(false);

    // Create Team State
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [newTeamName, setNewTeamName] = useState('');

    // Assign User State
    const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
    const [selectedTeam, setSelectedTeam] = useState(null);
    const [assignUserId, setAssignUserId] = useState('');
    const [assignRole, setAssignRole] = useState('LANCER');

    const fetchTeams = async () => {
        setLoading(true);
        try {
            const res = await api.get('/teams');
            setTeams(res.data);
        } catch (error) {
            message.error('Failed to load teams');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchTeams();
    }, []);

    const handleCreateTeam = async () => {
        if (!newTeamName) return;
        try {
            await api.post('/teams', { teamName: newTeamName });
            message.success('Team created');
            setIsCreateModalOpen(false);
            setNewTeamName('');
            fetchTeams();
        } catch (error) {
            message.error(error.response?.data?.error || 'Create failed');
        }
    };

    const handleAssignUser = async () => {
        if (!assignUserId || !selectedTeam) return;
        try {
            await api.post('/teams/assign', {
                userId: assignUserId,
                teamName: selectedTeam.name,
                roleType: assignRole
            });
            message.success('User assigned');
            setIsAssignModalOpen(false);
            setAssignUserId('');
            fetchTeams();
        } catch (error) {
            message.error(error.response?.data?.error || 'Assign failed');
        }
    };

    const handleRemoveUser = async (userId, teamName) => {
        try {
            await api.post('/teams/remove', { userId, teamName });
            message.success('User removed');
            fetchTeams();
        } catch (error) {
            message.error(error.response?.data?.error || 'Remove failed');
        }
    };

    const openAssignModal = (team) => {
        setSelectedTeam(team);
        setAssignRole('LANCER');
        setIsAssignModalOpen(true);
    };

    const handleDeleteTeam = (team) => {
        Modal.confirm({
            title: `Delete Team ${team.name}?`,
            icon: <ExclamationCircleOutlined />,
            content: 'This action cannot be undone. All channels, roles, and data will be permanently deleted. Chat logs will be archived to #chat-logs.',
            okText: 'Yes, Delete',
            okType: 'danger',
            cancelText: 'Cancel',
            onOk: async () => {
                try {
                    await api.delete(`/teams/${team._id}`);
                    message.success('Team deleted and logs archived');
                    fetchTeams();
                } catch (error) {
                    message.error('Failed to delete team');
                }
            }
        });
    };

    return (
        <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 24 }}>
                <Title level={2} style={{ color: 'white', margin: 0 }}>Teams</Title>
                <Button type="primary" icon={<PlusOutlined />} onClick={() => setIsCreateModalOpen(true)}>
                    Create Team
                </Button>
            </div>

            <Row gutter={[16, 16]}>
                {teams.map(team => (
                    <Col xs={24} lg={12} key={team._id}>
                        <Card
                            title={<span style={{ color: 'white' }}>{team.name}</span>}
                            bordered={false}
                            style={{ background: 'rgba(30,30,40,0.6)', backdropFilter: 'blur(10px)' }}
                            headStyle={{ borderBottom: '1px solid rgba(255,255,255,0.1)' }}
                            extra={
                                <Space>
                                    <Button size="small" icon={<UserAddOutlined />} onClick={() => openAssignModal(team)}>
                                        Assign User
                                    </Button>
                                    <Button
                                        size="small"
                                        danger
                                        type="primary"
                                        icon={<DeleteOutlined />}
                                        onClick={() => handleDeleteTeam(team)}
                                    >
                                        Delete
                                    </Button>
                                </Space>
                            }
                        >
                            <div style={{ marginBottom: 10 }}>
                                <Tag color="blue">LANCER Channel: #{team.slug}-lancer</Tag>
                                <Tag color="purple">JESTER Channel: #{team.slug}-jester</Tag>
                            </div>

                            <Table
                                dataSource={team.members}
                                rowKey="_id"
                                pagination={false}
                                size="small"
                                columns={[
                                    { title: 'User ID', dataIndex: 'userId', key: 'userId', render: text => <span style={{ color: 'white' }}>{text}</span> },
                                    {
                                        title: 'Role', dataIndex: 'roleType', key: 'roleType', render: role => (
                                            <Tag color={role === 'LANCER' ? 'blue' : 'purple'}>
                                                {role === 'LANCER' ? 'Lancer' : 'Juster'}
                                            </Tag>
                                        )
                                    },
                                    {
                                        title: 'Action', key: 'action', render: (_, record) => (
                                            <Button
                                                type="text"
                                                danger
                                                icon={<DeleteOutlined />}
                                                onClick={() => handleRemoveUser(record.userId, team.name)}
                                            />
                                        )
                                    }
                                ]}
                            />
                        </Card>
                    </Col>
                ))}
            </Row>

            {/* Create Team Modal */}
            <Modal title="Create New Team" open={isCreateModalOpen} onOk={handleCreateTeam} onCancel={() => setIsCreateModalOpen(false)}>
                <Input placeholder="Team Name" value={newTeamName} onChange={e => setNewTeamName(e.target.value)} />
            </Modal>

            {/* Assign User Modal */}
            <Modal title={`Assign User to ${selectedTeam?.name}`} open={isAssignModalOpen} onOk={handleAssignUser} onCancel={() => setIsAssignModalOpen(false)}>
                <Space direction="vertical" style={{ width: '100%' }}>
                    <Input placeholder="Discord User ID" value={assignUserId} onChange={e => setAssignUserId(e.target.value)} />
                    <Select value={assignRole} onChange={setAssignRole} style={{ width: '100%' }}>
                        <Select.Option value="LANCER">Lancer</Select.Option>
                        <Select.Option value="JUSTER">Juster</Select.Option>
                    </Select>
                </Space>
            </Modal>
        </div>
    );
};

export default TeamManagement;
