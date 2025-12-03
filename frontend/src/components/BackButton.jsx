import { useNavigate } from "react-router-dom";

export function BackButton() {
    const navigate = useNavigate();

    return (
        <div className="items-center flex justify-between items-center p-4 px-10">
                <button onClick={() => navigate(-1)} className="cursor-pointer">&lt;Back</button>
        </div>
    )
}